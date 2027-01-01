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
const CACHE_PREFIX = "mypdf-tr-v1:";
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "INPUT", "NOSCRIPT", "SVG"]);

function isValidLang(v: string | null): v is LangCode {
  return Boolean(v && LANGUAGES.some((l) => l.code === v));
}

function shouldAutoTranslate(text: string): boolean {
  const s = text.trim();
  if (s.length < 3 || s.length > 900) return false;
  // Must contain at least 2 ASCII letters (skip pure numbers, symbols, already non-Latin text)
  if (!/[A-Za-z]{2,}/.test(s)) return false;
  // Skip URLs, emails, filenames, and brand-only tokens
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
    // Keep cache bounded (~600 entries per language)
    const keys = Object.keys(cache);
    if (keys.length > 650) {
      const trimmed: Record<string, string> = {};
      for (const k of keys.slice(keys.length - 500)) trimmed[k] = cache[k];
      window.localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(trimmed));
      return;
    }
    window.localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(cache));
  } catch {
    // ignore storage quota
  }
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

  // Sync <html lang="..." dir="rtl|ltr"> + full-page 2-pass translation across ALL pages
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
        if (parentEl && parentTag && !SKIP_TAGS.has(parentTag) && !parentEl.closest("[data-i18n-managed]")) {
          const current = node.nodeValue ?? "";
          const base = originals.get(node) ?? current;
          const trimmed = base.trim();

          if (trimmed.length >= 2) {
            const dictHit = lookup.get(trimmed.toLowerCase());
            if (dictHit) {
              applyTranslationToNode(node, base, dictHit);
            } else if (cache[trimmed]) {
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

      // Pass 2: Full-content translation via /api/translate for remaining paragraphs/FAQs/guides
      const missingKeys = Array.from(pendingNodes.keys());
      if (missingKeys.length === 0 || cancelled) return;

      for (const k of missingKeys) inflightSet.add(k);
      setIsTranslating(true);

      try {
        // Process in chunks of 45 unique strings per request
        for (let i = 0; i < missingKeys.length; i += 45) {
          if (cancelled) break;
          const chunk = missingKeys.slice(i, i + 45);
          const res = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ target: lang, texts: chunk }),
          });
          if (!res.ok || cancelled) continue;
          const data = (await res.json()) as { translations?: string[] };
          const translatedList = data.translations;
          if (!Array.isArray(translatedList)) continue;

          chunk.forEach((origKey, idx) => {
            const tr = translatedList[idx];
            if (!tr) return;
            cache[origKey] = tr;
            const targets = pendingNodes.get(origKey) ?? [];
            for (const { node: tNode, base } of targets) {
              if (tNode.isConnected) {
                applyTranslationToNode(tNode, base, tr);
              }
            }
          });
          saveLangCache(lang, cache);
        }
      } catch {
        // Graceful offline fallback: Pass 1 dictionary translations remain intact
      } finally {
        for (const k of missingKeys) inflightSet.delete(k);
        if (!cancelled) setIsTranslating(false);
      }
    };

    // Run immediately on next tick + again after React paints route updates for instant real-time switch
    const rafId = window.requestAnimationFrame(() => {
      void translateTree(root);
    });
    const settleTimer = window.setTimeout(() => {
      if (!cancelled) void translateTree(root);
    }, 80);

    // Observe dynamic panels (e.g., after uploading a file, expanding FAQ, switching tabs)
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
