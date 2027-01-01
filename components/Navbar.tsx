"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, FileText, Globe, Menu, X } from "lucide-react";
import { LANGUAGES, type LangCode } from "@/lib/i18n";
import { useLanguage } from "@/components/LanguageProvider";

const LANG_HUB_PATHS = new Set(["/ar", "/ta", "/es", "/fr", "/hi", "/de", "/pt"]);

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const { lang, meta, t, setLang } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const handleSelectLanguage = (code: LangCode) => {
    setLang(code);
    setLangMenuOpen(false);
    if (pathname && LANG_HUB_PATHS.has(pathname)) {
      router.push(code === "en" ? "/" : `/${code}`);
    }
  };

  const navLinks = [
    { name: t.nav.pdfConverter, href: "/pdf-converter" },
    { name: t.nav.features, href: "/features" },
    { name: t.nav.faq, href: "/faq" },
    { name: t.nav.blogs, href: "/blogs" },
    { name: t.nav.feedback, href: "/feedback" },
    { name: t.nav.support, href: "/support-project" },
    { name: t.nav.contact, href: "/contact" },
  ];

  // Close language dropdown on outside click or Escape
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-red-800/70 bg-red-700/95 text-white shadow-md backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand Logo */}
          <div className="flex shrink-0 items-center">
            <Link
              href="/"
              className="flex items-center gap-2 text-lg font-extrabold tracking-tight sm:text-xl"
              onClick={() => setIsOpen(false)}
            >
              <span className="grid size-8 place-items-center rounded-lg bg-white/15 ring-1 ring-white/25">
                <FileText className="size-5 text-white" aria-hidden="true" />
              </span>
              <span>mypdf.site</span>
            </Link>
          </div>

          {/* Desktop Nav Links */}
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex xl:gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold text-white/95 transition-colors hover:bg-white/10 hover:text-white xl:px-3"
              >
                {link.name}
              </Link>
            ))}
          </nav>

          {/* Right Controls: Global Language Switcher + Mobile Menu */}
          <div className="flex items-center gap-2">
            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={langMenuOpen}
                aria-label={`${t.nav.language}: ${meta.nativeName}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/20 sm:px-3 sm:text-sm"
              >
                <Globe className="size-4 shrink-0" aria-hidden="true" />
                <span>{meta.nativeName}</span>
                <ChevronDown
                  className={`size-3.5 transition-transform ${langMenuOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>

              {langMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Select language"
                  className="absolute end-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 text-slate-900 shadow-2xl"
                >
                  <div className="border-b border-slate-100 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t.nav.language} (8)
                  </div>
                  {LANGUAGES.map((item) => {
                    const active = item.code === lang;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => handleSelectLanguage(item.code)}
                        className={`flex w-full items-center justify-between px-3 py-2 text-start text-sm transition ${
                          active
                            ? "bg-red-50 font-bold text-red-800"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="inline-flex w-7 justify-center rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px] font-extrabold text-slate-700">
                            {item.badge}
                          </span>
                          <span>{item.nativeName}</span>
                          {item.dir === "rtl" && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              RTL
                            </span>
                          )}
                        </span>
                        {active && <Check className="size-4 text-red-700" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-menu"
              className="rounded-lg p-1.5 text-white hover:bg-white/10 focus:outline-none lg:hidden"
            >
              {isOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isOpen && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="max-h-[calc(100vh-4rem)] space-y-1 overflow-y-auto border-t border-red-600/80 bg-red-800 px-3 pb-4 pt-2 lg:hidden"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-base font-semibold text-white hover:bg-red-700"
            >
              {link.name}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
