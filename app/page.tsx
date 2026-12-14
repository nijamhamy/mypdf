import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { Lock, MousePointerClick, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import ToolsExplorer from "@/app/pdf-converter/ToolsExplorer";
import BlogCard from "@/components/BlogCard";
import { toolById, toolGroups } from "@/lib/tool-directory";
import { getAllPosts } from "@/lib/blog";
import { FAQ_ITEMS } from "@/app/faq/faq-data";

// Re-check for new blog posts every 5 minutes so the home page stays fresh.
export const revalidate = 300;

const SITE_URL = siteConfig.url;

const HOME_TITLE = "Free Online PDF Tools – Merge, Split, Compress | mypdf.site"; // 60 characters
const HOME_DESC =
  "Merge, compress, sign and convert PDFs. Scan documents or create invoices, certificates, resumes and QR codes with free browser-based tools.";
const OG_IMAGE = { url: "/og-image.png", width: 1200, height: 630, alt: "mypdf.site – Free Online PDF Tools" };

export const metadata: Metadata = {
  // `absolute` skips the layout's "%s | mypdf.site" template, which would repeat the site name.
  title: { absolute: HOME_TITLE },
  description: HOME_DESC,
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "mypdf.site",
    locale: "en_US",
    title: HOME_TITLE,
    description:
      "Merge, split, compress, rotate, watermark, number and convert PDFs free in your browser. No signup. Files are not uploaded for processing.",
    images: [OG_IMAGE], // required here: a page-level openGraph replaces the layout's completely
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Online PDF Tools | mypdf.site",
    description: "Merge, split, compress and convert PDFs free in your browser. Private, fast and no signup.",
    images: [OG_IMAGE.url],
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

const LATEST_POSTS_COUNT = 3;
const orderedTools = toolGroups().flatMap(({ tools }) => tools);
const quickTasks = [
  ["merge-pdf", "Combine files"],
  ["compress-pdf", "Reduce file size"],
  ["pdf-to-word", "Edit text in Word"],
  ["sign-pdf", "Add a signature"],
] as const;

const FAQ_PREVIEW_IDS = ["is-it-free", "files-uploaded", "verify-privacy", "file-size"];

export default async function Home() {
  // If the blog source fails, the home page still renders without the blog section.
  let latestPosts: Awaited<ReturnType<typeof getAllPosts>> = [];
  try {
    latestPosts = (await getAllPosts()).slice(0, LATEST_POSTS_COUNT);
  } catch {
    latestPosts = [];
  }

  const faqPreview = FAQ_PREVIEW_IDS.map((id) => FAQ_ITEMS.find((faq) => faq.id === id)).filter(
    (faq): faq is (typeof FAQ_ITEMS)[number] => Boolean(faq)
  );

  // Linked to the WebSite and Organization nodes defined in app/layout.tsx through their @id values.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: HOME_TITLE,
        description: HOME_DESC,
        inLanguage: "en",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/#app` },
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE_URL}/#app`,
        name: "mypdf.site",
        url: SITE_URL,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires a modern web browser",
        isAccessibleForFree: true,
        description:
          "Free browser-based PDF tools to merge, split, rotate, watermark, number and convert PDF files without uploading them to a server.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: orderedTools.map((tool) => tool.title),
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "ItemList",
        "@id": `${SITE_URL}/#tools`,
        name: "Free PDF and document tools",
        itemListElement: orderedTools.map((tool, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: tool.title,
          url: `${SITE_URL}${tool.href}`,
        })),
      },
    ],
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <section className="px-4 pb-6 pt-5 sm:px-6 sm:pt-8">
        <div className="mx-auto grid max-w-7xl gap-8 overflow-hidden rounded-[2rem] bg-[#25151a] px-5 py-9 text-white shadow-xl sm:px-10 sm:py-12 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:px-14">
          <div>
            <h1 className="max-w-[12ch] text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">PDF and document tools</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-rose-50/85 sm:text-lg">
              Merge, convert, sign and scan files. Create invoices, certificates or resumes, right in your browser.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="#tools" className="inline-flex min-h-12 items-center rounded-xl bg-white px-5 font-bold text-[#361a22] hover:bg-rose-100">Find a tool</a>
              <span className="inline-flex items-center gap-2 text-sm text-rose-50"><Lock size={16} aria-hidden="true" /> Files stay on your device</span>
            </div>
          </div>
          <nav aria-label="Common PDF tasks" className="rounded-2xl border border-white/15 bg-white/8 p-3 sm:p-4">
            <h2 className="mb-3 flex items-center gap-2 px-1 font-semibold text-white"><Sparkles aria-hidden="true" size={18} className="text-rose-200" /> Quick start</h2>
            <ul className="grid grid-cols-2 gap-2 sm:gap-3">
              {quickTasks.map(([id, label]) => {
                const tool = toolById(id);
                if (!tool) return null;
                return <li key={id}>
                  <Link href={tool.href} className="flex h-full flex-col gap-2 rounded-xl border border-white/15 bg-white p-3 text-[#25151a] transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300 sm:p-4">
                    <tool.icon aria-hidden="true" size={22} className={tool.iconColor} />
                    <span className="text-sm font-bold sm:text-base">{tool.title}</span>
                    <span className="text-sm text-slate-600">{label}</span>
                  </Link>
                </li>;
              })}
            </ul>
          </nav>
        </div>
      </section>

      <div className="px-4 pb-14 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-14">
          <ToolsExplorer anchor="tools" />

          <section id="how-it-works" aria-label="Using MyPDF tools" className="scroll-mt-24 grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-3 sm:p-7">
            {([
              [ShieldCheck, "Local processing", "Your files are processed in your browser."],
              [MousePointerClick, "No account needed", "Open a tool and start with your files."],
              [Smartphone, "Works on phones", "Choose files and download results from your phone or tablet."],
            ] as const).map(([Icon, title, detail]) => {
              return <div key={title} className="flex gap-3">
                <Icon size={22} className="mt-0.5 shrink-0 text-red-800" aria-hidden="true" />
                <div><h2 className="font-bold text-slate-950">{title}</h2><p className="mt-1 text-sm text-slate-600">{detail}</p></div>
              </div>;
            })}
          </section>

          {latestPosts.length > 0 && (
            <section aria-labelledby="blog-heading" className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 id="blog-heading" className="text-2xl font-bold text-gray-900 sm:text-3xl">
                    PDF guides
                  </h2>
                  <p className="mt-1 text-sm text-gray-700">Practical guides and tips for everyday PDF work.</p>
                </div>
                <Link href="/blogs" className="text-sm font-semibold text-red-800 underline-offset-2 hover:underline">
                  View all guides
                </Link>
              </div>

              {/* Phone: 1 column, 2 cards. Tablet: 2 columns, 2 cards. Desktop: 3 columns, 3 cards. */}
              <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {latestPosts.map((post, index) => (
                  <li key={post.id} className={index >= 2 ? "hidden lg:block" : undefined}>
                    <BlogCard post={post} />
                  </li>
                ))}
              </ul>

            </section>
          )}

          <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-3xl space-y-5">
            <h2 id="faq-heading" className="text-center text-2xl font-bold text-gray-900 sm:text-3xl">Quick answers</h2>
            <div className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white">
              {faqPreview.map((faq) => (
                <details key={faq.id} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-gray-900">
                    <span>{faq.question}</span>
                    <span className="text-xl leading-none text-gray-700 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-gray-700">{faq.answer}</p>
                </details>
              ))}
            </div>
            <p className="text-center text-sm">
              <Link href="/faq" className="font-semibold text-red-800 underline">See all {FAQ_ITEMS.length} questions</Link>
            </p>
          </section>

        </div>
      </div>
    </main>
  );
}
