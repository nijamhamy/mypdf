"use client";

import Link from "next/link";
import { TOOLS } from "@/lib/tools";
import { useLanguage } from "@/components/LanguageProvider";
import { GUIDE_UI, getLocalizedTool } from "@/lib/tool-translations";

interface ToolSeoContentProps {
  /** Must match a tool id in TOOLS. */
  id: string;
  /** Tool-specific usage steps (required). */
  steps: string[];
  /** Optional overrides. If omitted, the tool's own fields in lib/tools are used. */
  intro?: string;
  useCases?: string[];
  tips?: string[];
  limitations?: string[];
  /** Set to false if the page already shows its own privacy note. */
  showPrivacyNote?: boolean;
}

function Section({
  id,
  title,
  items,
  ordered = false,
}: {
  id: string;
  title: string;
  items: string[];
  ordered?: boolean;
}) {
  if (items.length === 0) return null;
  const List = ordered ? "ol" : "ul";
  return (
    <section aria-labelledby={id} className="mt-8">
      <h3 id={id} className="text-xl font-bold text-gray-900">
        {title}
      </h3>
      <List
        className={`mt-4 space-y-2 ps-5 leading-relaxed text-gray-800 ${
          ordered ? "list-decimal space-y-3" : "list-disc"
        }`}
      >
        {items.map((item, index) => (
          <li key={`${id}-${index}`}>{item}</li>
        ))}
      </List>
    </section>
  );
}

export default function ToolSeoContent({
  id,
  steps,
  intro,
  useCases,
  tips,
  limitations,
  showPrivacyNote = true,
}: ToolSeoContentProps) {
  const { lang } = useLanguage();
  const labels = GUIDE_UI[lang];

  const tool = TOOLS.find((item) => item.id === id);
  if (!tool) return null;

  const locTool = getLocalizedTool(lang, tool.id, tool.title, tool.short);
  const introText = lang === "en" ? (intro ?? tool.intro ?? tool.short) : locTool.short;
  const useCaseList = useCases ?? tool.useCases ?? [];
  const tipList = tips ?? tool.tips ?? [];
  const limitList = limitations ?? tool.limitations ?? [];
  const points = tool.points ?? [];
  const faqs = tool.faqs ?? [];

  const sameCategory = TOOLS.filter((item) => item.id !== tool.id && item.category === tool.category);
  const others = TOOLS.filter((item) => item.id !== tool.id && item.category !== tool.category);
  const relatedTools = [...sameCategory, ...others].slice(0, 4);

  const headingId = `${tool.id}-guide-heading`;

  return (
    <section
      aria-labelledby={headingId}
      className="mx-auto mt-10 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 sm:p-10"
    >
      <header>
        <h2 id={headingId} className="text-2xl font-bold text-gray-900 sm:text-3xl">
          {labels.guidePrefix} {locTool.title}
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-gray-700">{introText}</p>
      </header>

      <Section id={`${tool.id}-steps-heading`} title={labels.howToUse} items={steps} ordered />
      <Section id={`${tool.id}-usecases-heading`} title={labels.whenHelps} items={useCaseList} />
      <Section id={`${tool.id}-features-heading`} title={labels.whatItCanDo} items={points} />
      <Section id={`${tool.id}-tips-heading`} title={labels.tips} items={tipList} />
      <Section id={`${tool.id}-limits-heading`} title={labels.limits} items={limitList} />

      {faqs.length > 0 && (
        <section aria-labelledby={`${tool.id}-faq-heading`} className="mt-8">
          <h3 id={`${tool.id}-faq-heading`} className="text-xl font-bold text-gray-900">
            {labels.faq}
          </h3>
          <div className="mt-4 space-y-3">
            {faqs.map((faq) => (
              <details key={faq.q} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <summary className="cursor-pointer font-semibold text-gray-900">{faq.q}</summary>
                <p className="mt-3 leading-relaxed text-gray-800">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {relatedTools.length > 0 && (
        <nav aria-labelledby={`${tool.id}-related-heading`} className="mt-8">
          <h3 id={`${tool.id}-related-heading`} className="text-xl font-bold text-gray-900">
            {labels.relatedTools}
          </h3>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {relatedTools.map((relatedTool) => {
              const locRel = getLocalizedTool(lang, relatedTool.id, relatedTool.title, relatedTool.short);
              return (
                <li key={relatedTool.id}>
                  <Link
                    href={relatedTool.href}
                    className="block rounded-xl border border-gray-200 bg-white p-4 transition hover:border-red-300 hover:bg-red-50/40"
                  >
                    <span className="block font-semibold text-gray-900">{locRel.title}</span>
                    <span className="mt-1 block text-sm text-gray-700">{locRel.short}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {showPrivacyNote && (
        <aside className="mt-8 rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-green-950">
          <p className="font-semibold">{labels.privacyTitle}</p>
          <p className="mt-1 leading-relaxed">
            {labels.privacyBody}{" "}
            <Link href="/privacy" className="underline">
              {labels.privacyPolicy}
            </Link>
          </p>
        </aside>
      )}
    </section>
  );
}
