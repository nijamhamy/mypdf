import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, MousePointerClick, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { SITE as siteConfig } from "@/lib/site";
import { DICTIONARIES, LANGUAGES, LangCode, getLangMeta } from "@/lib/i18n";
import { getLocalizedTool } from "@/lib/tool-translations";
import { toolGroups } from "@/lib/tool-directory";
import SyncLangOnMount from "@/components/SyncLangOnMount";

export const dynamicParams = false;

const NON_EN_LANGS: Array<Exclude<LangCode, "en">> = ["ar", "ta", "es", "fr", "hi", "de", "pt"];

const OG_LOCALES: Record<Exclude<LangCode, "en">, string> = {
  ar: "ar_AR",
  ta: "ta_IN",
  es: "es_ES",
  fr: "fr_FR",
  hi: "hi_IN",
  de: "de_DE",
  pt: "pt_BR",
};

const SEO_TITLES: Record<Exclude<LangCode, "en">, string> = {
  ar: "أدوات PDF مجانية أونلاين – دمج، ضغط، تحويل إلى Excel و Word | mypdf.site",
  ta: "இலவச PDF டூல்கள் – இணைப்பு, சுருக்கு, Excel & Word மாற்றம் | mypdf.site",
  es: "Herramientas PDF Gratis Online – Unir, Comprimir, Excel y Word | mypdf.site",
  fr: "Outils PDF Gratuits en Ligne – Fusionner, Compresser, Excel & Word | mypdf.site",
  hi: "फ्री ऑनलाइन PDF टूल्स – मर्ज, कंप्रेस, Excel और Word कन्वर्टर | mypdf.site",
  de: "Kostenlose PDF-Tools Online – Zusammenfügen, Komprimieren & Excel | mypdf.site",
  pt: "Ferramentas PDF Grátis Online – Juntar, Comprimir, Excel e Word | mypdf.site",
};

const SITE_URL = siteConfig.url;

export function generateStaticParams() {
  return NON_EN_LANGS.map((lang) => ({ lang }));
}

function isSupportedNonEn(v: string): v is Exclude<LangCode, "en"> {
  return (NON_EN_LANGS as string[]).includes(v);
}

function buildHreflangAlternates(): Record<string, string> {
  const map: Record<string, string> = {
    en: `${SITE_URL}/`,
    "x-default": `${SITE_URL}/`,
  };
  for (const code of NON_EN_LANGS) {
    map[code] = `${SITE_URL}/${code}`;
  }
  return map;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isSupportedNonEn(lang)) {
    return { title: "Not Found", robots: { index: false, follow: false } };
  }

  const dict = DICTIONARIES[lang];
  const title = SEO_TITLES[lang];
  const description = dict.hero.subtitle;
  const pageUrl = `${SITE_URL}/${lang}`;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: pageUrl,
      languages: buildHreflangAlternates(),
    },
    openGraph: {
      type: "website",
      url: pageUrl,
      siteName: "mypdf.site",
      locale: OG_LOCALES[lang],
      title,
      description,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.png"],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export default async function LocalizedHomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSupportedNonEn(lang)) notFound();

  const meta = getLangMeta(lang);
  const t = DICTIONARIES[lang];
  const groups = toolGroups().filter((g) => g.tools.length > 0);
  const allTools = groups.flatMap((g) => g.tools);
  const pageUrl = `${SITE_URL}/${lang}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: SEO_TITLES[lang],
        description: t.hero.subtitle,
        inLanguage: lang,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "ItemList",
        name: t.hero.title,
        numberOfItems: allTools.length,
        itemListElement: allTools.map((tool, idx) => {
          const loc = getLocalizedTool(lang, tool.id, tool.title, tool.short);
          return {
            "@type": "ListItem",
            position: idx + 1,
            name: loc.title,
            url: `${SITE_URL}${tool.href}`,
          };
        }),
      },
    ],
  };

  return (
    <main dir={meta.dir} lang={lang} className="min-h-screen bg-gray-50">
      <SyncLangOnMount lang={lang} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* Localized Hero */}
      <section className="px-4 pb-6 pt-5 sm:px-6 sm:pt-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#25151a] via-[#2d141b] to-[#19151b] px-5 py-9 text-white shadow-xl sm:px-10 sm:py-12 lg:px-14">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-300/25 bg-white/10 px-3.5 py-1 text-xs font-bold text-rose-100">
              <ShieldCheck size={14} className="text-emerald-300" aria-hidden="true" />
              {t.hero.badge}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t.hero.title}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-rose-50/85 sm:text-lg">
              {t.hero.subtitle}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href="#localized-tools"
                className="inline-flex min-h-12 items-center rounded-xl bg-white px-6 font-extrabold text-[#361a22] transition hover:bg-rose-100"
              >
                {t.hero.cta} ({allTools.length})
              </a>
              <span className="inline-flex items-center gap-2 text-sm text-rose-100">
                <Lock size={16} className="text-rose-300" aria-hidden="true" />
                {t.hero.privacyNote}
              </span>
            </div>
          </div>

          {/* Language Hub Switcher Links (great for crawlable hreflang discovery!) */}
          <nav aria-label="Languages" className="mt-7 flex flex-wrap items-center gap-2 border-t border-white/10 pt-5">
            {LANGUAGES.map((l) => {
              const href = l.code === "en" ? "/" : `/${l.code}`;
              const active = l.code === lang;
              return (
                <Link
                  key={l.code}
                  href={href}
                  hrefLang={l.code}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-white text-[#25151a]"
                      : "border border-white/20 bg-white/10 text-rose-100 hover:bg-white/20"
                  }`}
                >
                  {l.nativeName}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* All 34 Server-Rendered Localized Tool Cards */}
      <div id="localized-tools" className="mx-auto max-w-7xl space-y-10 px-4 pb-16 pt-4 sm:px-6">
        {groups.map(({ id, label, icon: Icon, color, border, tools }) => (
          <section key={id} className="space-y-3" aria-labelledby={`loc-${id}`}>
            <div className="flex items-center gap-3">
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${color}`}>
                <Icon size={19} aria-hidden="true" />
              </span>
              <h2 id={`loc-${id}`} className="text-xl font-extrabold text-slate-950 sm:text-2xl">
                {t.explorer.groups[id] ?? label}
              </h2>
            </div>

            <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((tool) => {
                const loc = getLocalizedTool(lang, tool.id, tool.title, tool.short);
                return (
                  <li key={tool.id}>
                    <Link
                      href={`${tool.href}?lang=${lang}`}
                      className={`group flex h-full items-start gap-3 rounded-2xl border bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md ${border}`}
                    >
                      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${color}`}>
                        <tool.icon size={22} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold leading-snug text-slate-950 group-hover:text-red-800">
                          {loc.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">{loc.short}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {/* Localized Trust Strip */}
        <section className="grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-3 sm:p-8">
          {(
            [
              [ShieldCheck, t.howItWorks.localTitle, t.howItWorks.localDesc],
              [MousePointerClick, t.howItWorks.noAccountTitle, t.howItWorks.noAccountDesc],
              [Smartphone, t.howItWorks.mobileTitle, t.howItWorks.mobileDesc],
            ] as const
          ).map(([Icon, title, detail]) => (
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

        <div className="text-center">
          <Link
            href="/pdf-converter"
            className="inline-flex items-center gap-2 rounded-xl bg-red-700 px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-red-800"
          >
            <Sparkles size={16} aria-hidden="true" />
            {t.hero.cta}
          </Link>
        </div>
      </div>
    </main>
  );
}
