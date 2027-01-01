"use client";

import { useEffect, useRef } from "react";
import type { LangCode } from "@/lib/i18n";
import { useLanguage } from "@/components/LanguageProvider";

export default function SyncLangOnMount({ lang }: { lang: LangCode }) {
  const { setLang } = useLanguage();
  const appliedRef = useRef<LangCode | null>(null);

  useEffect(() => {
    if (appliedRef.current !== lang) {
      appliedRef.current = lang;
      setLang(lang);
    }
  }, [lang, setLang]);

  return null;
}
