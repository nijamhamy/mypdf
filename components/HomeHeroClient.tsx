"use client";

import Link from "next/link";
import { Lock, MousePointerClick, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { getLocalizedTool } from "@/lib/tool-translations";
import { toolById } from "@/lib/tool-directory";

const QUICK_TASK_IDS = ["merge-pdf", "pdf-to-excel", "compress-pdf", "sanitize-pdf"] as const;

export function HomeHeroClient({ totalTools }: { totalTools: number }) {
  const { lang, t } = useLanguage();

  return (
    <section data-i18n-managed="true" className="px-4 pb-6 pt-5 sm:px-6 sm:pt-8">
      <div className="relative mx-auto grid max-w-7xl gap-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#25151a] via-[#2d141b] to-[#19151b] px-5 py-9 text-white shadow-xl ring-1 ring-white/10 sm:px-10 sm:py-12 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:px-14">
        {/* Subtle decorative crimson glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 end-10 size-72 rounded-full bg-red-600/20 blur-3xl"
        />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-300/25 bg-white/10 px-3.5 py-1 text-xs font-bold text-rose-100">
            <ShieldCheck size={14} className="text-emerald-300" aria-hidden="true" />
            {t.hero.badge}
          </span>

          <h1 className="mt-4 max-w-[16ch] text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            {t.hero.title}
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-rose-50/85 sm:text-lg">
            {t.hero.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href="#tools"
              className="inline-flex min-h-12 items-center rounded-xl bg-white px-6 font-extrabold text-[#361a22] shadow-sm transition hover:bg-rose-100"
            >
              {t.hero.cta}
            </a>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-rose-100">
              <Lock size={16} className="text-rose-300" aria-hidden="true" />
              {t.hero.privacyNote}
            </span>
          </div>

          {/* Live Trust Stats */}
          <div className="mt-7 grid max-w-md grid-cols-3 gap-3 border-t border-white/10 pt-5">
            <div>
              <p className="text-2xl font-extrabold text-white">{totalTools}+</p>
              <p className="text-xs text-rose-100/80">{t.hero.statTools}</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-emerald-300">100%</p>
              <p className="text-xs text-rose-100/80">{t.hero.statLocal}</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-amber-300">8</p>
              <p className="text-xs text-rose-100/80">{t.nav.language}s</p>
            </div>
          </div>
        </div>

        <nav
          aria-label="Common PDF tasks"
          className="relative rounded-2xl border border-white/15 bg-white/8 p-3.5 backdrop-blur-sm sm:p-4"
        >
          <h2 className="mb-3 flex items-center gap-2 px-1 text-sm font-bold uppercase tracking-wider text-rose-100">
            <Sparkles aria-hidden="true" size={16} className="text-rose-300" />
            {t.hero.quickStart}
          </h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {QUICK_TASK_IDS.map((id) => {
              const tool = toolById(id);
              if (!tool) return null;
              const loc = getLocalizedTool(lang, tool.id, tool.title, tool.short);
              return (
                <li key={id}>
                  <Link
                    href={tool.href}
                    className="flex h-full flex-col gap-2 rounded-xl border border-white/15 bg-white p-3.5 text-[#25151a] transition-all hover:-translate-y-0.5 hover:bg-rose-50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300 sm:p-4"
                  >
                    <tool.icon aria-hidden="true" size={22} className={tool.iconColor} />
                    <span className="text-sm font-extrabold leading-snug sm:text-base">{loc.title}</span>
                    <span className="text-xs font-medium text-slate-600 sm:text-sm">
                      {t.hero.quickTasks[id] ?? loc.short}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </section>
  );
}

export function HomeHowItWorksClient() {
  const { t } = useLanguage();
  const items = [
    [ShieldCheck, t.howItWorks.localTitle, t.howItWorks.localDesc],
    [MousePointerClick, t.howItWorks.noAccountTitle, t.howItWorks.noAccountDesc],
    [Smartphone, t.howItWorks.mobileTitle, t.howItWorks.mobileDesc],
  ] as const;

  return (
    <section
      id="how-it-works"
      data-i18n-managed="true"
      aria-label="Using MyPDF tools"
      className="grid scroll-mt-24 gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-3 sm:p-8"
    >
      {items.map(([Icon, title, detail]) => (
        <div key={title} className="flex gap-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700">
            <Icon size={20} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-extrabold text-slate-950">{title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{detail}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export function HomeSectionHeaderClient({
  kind,
  totalFaqs,
}: {
  kind: "guides" | "faq-title" | "faq-link";
  totalFaqs?: number;
}) {
  const { t } = useLanguage();
  if (kind === "guides") {
    return (
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="blog-heading" className="text-2xl font-extrabold text-gray-900 sm:text-3xl">
            {t.sections.guidesTitle}
          </h2>
          <p className="mt-1 text-sm text-gray-700">{t.sections.guidesSubtitle}</p>
        </div>
        <Link href="/blogs" className="text-sm font-bold text-red-800 underline-offset-2 hover:underline">
          {t.sections.viewAllGuides}
        </Link>
      </div>
    );
  }
  if (kind === "faq-title") {
    return (
      <h2 id="faq-heading" className="text-center text-2xl font-extrabold text-gray-900 sm:text-3xl">
        {t.sections.faqTitle}
      </h2>
    );
  }
  return (
    <p className="text-center text-sm">
      <Link href="/faq" className="font-bold text-red-800 underline">
        {t.sections.seeAllQuestions} ({totalFaqs})
      </Link>
    </p>
  );
}
