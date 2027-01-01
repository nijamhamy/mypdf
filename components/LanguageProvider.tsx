"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { DICTIONARIES, LANGUAGES, LangCode, LangMeta, UiDictionary, getLangMeta } from "@/lib/i18n";
import { getPhraseLookup } from "@/lib/ui-phrases";

interface LanguageContextValue {
  lang: LangCode;
  meta: LangMeta;
  t: UiDictionary;
  setLang: (code: LangCode) => void;
  isTranslating: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  meta: LANGUAGES[0],
  t: DICTIONARIES.en,
  setLang: () => {},
  isTranslating: false,
});

const STORAGE_KEY = "mypdf-site-lang";
const CACHE_PREFIX = "mypdf-tr-v2:";
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "INPUT", "NOSCRIPT", "SVG", "IFRAME", "INS"]);
const SKIP_SELECTOR = "[data-i18n-managed], .adsbygoogle, .google-auto-placed, [data-ad-client], [data-ad-slot], [id^='google_ads_'], [id^='aswift_']";
const SEP = "\n§§§\n";

function isValidLang(v: string | null): v is LangCode {
  return Boolean(v && LANGUAGES.some((l) => l.code === v));
}

function shouldAutoTranslate(text: string): boolean {
  const s = text.trim();
  if (s.length < 3 || s.length > 900) return false;
  if (!/[A-Za-z]{2,}/.test(s)) return false;
  if (/^(https?:\/\/|mailto:|www\.)/i.test(s)) return false;
  if (/^(mypdf\.site|MyPDF|PDF|JSON|CSV|XLSX|MP3|WAV|AIFF|WebM|OCR|ATS|QR|RTL|EN|AR|TA|ES|FR|HI|DE|PT)$/i.test(s)) {
    return false;
  }
  return true;
}

function loadLangCache(lang: string): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${lang}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveLangCache(lang: string, cache: Record<string, string>) {
  try {
    const keys = Object.keys(cache);
    if (keys.length > 700) {
      const trimmed: Record<string, string> = {};
      for (const k of keys.slice(keys.length - 550)) trimmed[k] = cache[k];
      window.localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(trimmed));
      return;
    }
    window.localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(cache));
  } catch {
    // ignore storage quota
  }
}

async function translateSingleBrowser(text: string, target: string): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) return text;
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return text;
  return (
    (data[0] as unknown[])
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
      .join("")
      .trim() || text
  );
}

async function translateBatchBrowser(items: string[], target: string): Promise<string[]> {
  if (items.length === 0) return [];
  if (items.length === 1) {
    return [await translateSingleBrowser(items[0], target)];
  }
  const joined = items.join(SEP);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(joined)}`;
  const res = await fetch(url);
  if (!res.ok) return items;
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return items;
  const full = (data[0] as unknown[])
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
    .join("");
  const parts = full.split(/\s*§§§\s*/);
  if (parts.length === items.length) {
    return parts.map((p, idx) => p.trim() || items[idx]);
  }
  // Safe fallback to parallel individual requests if separator drifted
  return Promise.all(items.map((item) => translateSingleBrowser(item, target).catch(() => item)));
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>("en");
  const [isTranslating, setIsTranslating] = useState(false);
  const pathname = usePathname();
  const originalsRef = useRef<WeakMap<Text, string>>(new WeakMap());

  // Restore user preference (or ?lang= query param) on mount without SSR hydration mismatch
  useEffect(() => {
    try {
      const urlLang = new URLSearchParams(window.location.search).get("lang");
      if (isValidLang(urlLang)) {
        if (urlLang !== "en") {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setLangState(urlLang);
        }
        window.localStorage.setItem(STORAGE_KEY, urlLang);
        return;
      }
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isValidLang(saved) && saved !== "en") {
        setLangState(saved);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  // Sync <html lang="..." dir="rtl|ltr"> + browser-direct 2-pass full-page translation across ALL pages
  useEffect(() => {
    const meta = getLangMeta(lang);
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;

    const root = document.getElementById("main-content");
    if (!root) return;

    const originals = originalsRef.current;
    let cancelled = false;
    const inflightSet = new Set<string>();

    const applyTranslationToNode = (node: Text, base: string, translated: string) => {
      if (!originals.has(node)) originals.set(node, base);
      const leading = base.match(/^\s*/)?.[0] ?? "";
      const trailing = base.match(/\s*$/)?.[0] ?? "";
      const nextVal = `${leading}${translated}${trailing}`;
      if (node.nodeValue !== nextVal) {
        node.nodeValue = nextVal;
      }
    };

    const translateTree = async (container: Node) => {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode() as Text | null;

      if (lang === "en") {
        while (node) {
          const orig = originals.get(node);
          if (orig !== undefined && node.nodeValue !== orig) {
            node.nodeValue = orig;
          }
          node = walker.nextNode() as Text | null;
        }
        setIsTranslating(false);
        return;
      }

      const lookup = getPhraseLookup(lang);
      const cache = loadLangCache(lang);
      const pendingNodes = new Map<string, Array<{ node: Text; base: string }>>();

      // Pass 1: Instant 0ms offline dictionary + localStorage cache
      while (node) {
        const parentEl = node.parentElement;
        const parentTag = parentEl?.tagName;
        if (parentEl && parentTag && !SKIP_TAGS.has(parentTag) && !parentEl.closest(SKIP_SELECTOR)) {
          const current = node.nodeValue ?? "";
          const base = originals.get(node) ?? current;
          const trimmed = base.trim();

          if (trimmed.length >= 2) {
            const dictHit = lookup.get(trimmed.toLowerCase());
            if (dictHit) {
              applyTranslationToNode(node, base, dictHit);
            } else if (cache[trimmed] && cache[trimmed] !== trimmed) {
              applyTranslationToNode(node, base, cache[trimmed]);
            } else if (shouldAutoTranslate(trimmed) && !inflightSet.has(trimmed)) {
              const list = pendingNodes.get(trimmed) ?? [];
              list.push({ node, base });
              pendingNodes.set(trimmed, list);
            }
          }
        }
        node = walker.nextNode() as Text | null;
      }

      // Pass 2: Browser-direct batched translation (works on Netlify without AWS datacenter IP blocking!)
      const missingKeys = Array.from(pendingNodes.keys());
      if (missingKeys.length === 0 || cancelled) return;

      for (const k of missingKeys) inflightSet.add(k);
      setIsTranslating(true);

      try {
        // Group into small URL-safe batches (~1200 chars each, max 10 strings)
        const batches: string[][] = [];
        let cur: string[] = [];
        let curLen = 0;
        for (const k of missingKeys) {
          if (cur.length >= 10 || curLen + k.length > 1200) {
            if (cur.length > 0) batches.push(cur);
            cur = [];
            curLen = 0;
          }
          cur.push(k);
          curLen += k.length + SEP.length;
        }
        if (cur.length > 0) batches.push(cur);

        // Run up to 3 batches at a time
        for (let i = 0; i < batches.length; i += 3) {
          if (cancelled) break;
          const slice = batches.slice(i, i + 3);
          const results = await Promise.all(
            slice.map((batch) => translateBatchBrowser(batch, lang).catch(() => batch))
          );

          slice.forEach((batch, bIdx) => {
            const translatedList = results[bIdx];
            batch.forEach((origKey, idx) => {
              const tr = translatedList[idx];
              if (!tr || tr.trim() === origKey) return;
              cache[origKey] = tr;
              const targets = pendingNodes.get(origKey) ?? [];
              for (const { node: tNode, base } of targets) {
                if (tNode.isConnected) {
                  applyTranslationToNode(tNode, base, tr);
                }
              }
            });
          });
          saveLangCache(lang, cache);
        }
      } catch {
        // Graceful offline fallback: Pass 1 dictionary remains active
      } finally {
        for (const k of missingKeys) inflightSet.delete(k);
        if (!cancelled) setIsTranslating(false);
      }
    };

    const rafId = window.requestAnimationFrame(() => {
      void translateTree(root);
    });
    const settleTimer = window.setTimeout(() => {
      if (!cancelled) void translateTree(root);
    }, 80);

    let observer: MutationObserver | null = null;
    let debounceTimer: number | null = null;
    if (lang !== "en") {
      observer = new MutationObserver((mutations) => {
        const hasElements = mutations.some((m) =>
          Array.from(m.addedNodes).some((n) => n.nodeType === Node.ELEMENT_NODE)
        );
        if (!hasElements) return;
        if (debounceTimer !== null) window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(() => {
          if (!cancelled) void translateTree(root);
        }, 180);
      });
      observer.observe(root, { childList: true, subtree: true });
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      observer?.disconnect();
    };
  }, [lang, pathname]);

  const setLang = useCallback((code: LangCode) => {
    setLangState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      meta: getLangMeta(lang),
      t: DICTIONARIES[lang],
      setLang,
      isTranslating,
    }),
    [isTranslating, lang, setLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
      {isTranslating && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 end-4 z-50 flex items-center gap-2 rounded-full border border-red-200 bg-white/95 px-3.5 py-2 text-xs font-bold text-red-800 shadow-lg backdrop-blur"
        >
          <span className="size-2 animate-ping rounded-full bg-red-600" />
          <span>{getLangMeta(lang).nativeName}...</span>
        </div>
      )}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
