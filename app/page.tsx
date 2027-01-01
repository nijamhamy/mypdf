import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import ToolsExplorer from "@/app/pdf-converter/ToolsExplorer";
import BlogCard from "@/components/BlogCard";
import { HomeHeroClient, HomeHowItWorksClient, HomeSectionHeaderClient } from "@/components/HomeHeroClient";
import { toolGroups } from "@/lib/tool-directory";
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
  alternates: {
    canonical: `${SITE_URL}/`,
    languages: {
      en: `${SITE_URL}/`,
      ar: `${SITE_URL}/ar`,
      ta: `${SITE_URL}/ta`,
      es: `${SITE_URL}/es`,
      fr: `${SITE_URL}/fr`,
      hi: `${SITE_URL}/hi`,
      de: `${SITE_URL}/de`,
      pt: `${SITE_URL}/pt`,
      "x-default": `${SITE_URL}/`,
    },
  },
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

      <HomeHeroClient totalTools={orderedTools.length} />

      <div className="px-4 pb-14 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-14">
          <ToolsExplorer anchor="tools" />

          <HomeHowItWorksClient />

          {latestPosts.length > 0 && (
            <section aria-labelledby="blog-heading" className="space-y-6">
              <HomeSectionHeaderClient kind="guides" />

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
            <HomeSectionHeaderClient kind="faq-title" />
            <div className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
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
            <HomeSectionHeaderClient kind="faq-link" totalFaqs={FAQ_ITEMS.length} />
          </section>

        </div>
      </div>
    </main>
  );
}
