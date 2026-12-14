import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import CompressPdfClient from "./CompressPdfClient";

const SITE = siteConfig.url;
const SLUG = "compress-pdf";
const PAGE_URL = `${SITE}/${SLUG}`;
// 51 characters including " | MyPDF.site"
const TITLE = "Compress PDF Online: Set a Target Size | MyPDF.site";
// 154 characters
const DESCRIPTION =
  "Compress a PDF online with a target size in MB. Choose to keep text or maximize savings, with optional grayscale. Processed in your browser, not uploaded.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "mypdf.site",
    type: "website",
    locale: "en_US",
        images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "mypdf.site" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
        images: ["/og-image.png"],
  },
};

const FAQS = [
  {
    question: "Is my PDF uploaded to a server?",
    answer:
      "The page states that the PDF is processed entirely in your browser and is never uploaded to our server. Keep a backup of the original and review the result before deleting anything.",
  },
  {
    question: "Why did my PDF not get smaller?",
    answer:
      "Files that are mostly text or vector graphics have little to shrink, and images that are already small or tightly compressed are left alone. If the result is not smaller than the original, the tool returns the original unchanged and says so.",
  },
  {
    question: "Is text still selectable after compression?",
    answer:
      "It depends on the mode. Keep text and vectors recompresses images only, so text stays selectable. Maximum compression rebuilds every page as an image, so text is no longer selectable. Auto starts with the first approach and only switches when a target is set and not reached.",
  },
  {
    question: "What happens if the target size is not reached?",
    answer:
      "The tool still offers the smaller file it found and shows a message that it is above your target, with suggestions: try Maximum compression, grayscale, or a higher target. Reaching a particular size is never guaranteed.",
  },
  {
    question: "What does the grayscale option change?",
    answer:
      "It converts pixels to gray values. In the text-preserving modes, only images that get recompressed are affected, while in Maximum compression every page image is. Colored content will lose its color, so check the result before sharing.",
  },
  {
    question: "Can I compress several PDFs or very large files?",
    answer:
      "The tool takes one PDF at a time. Large files need a lot of device memory, and the error message suggests an unlocked copy or a desktop browser if processing fails. Success on very large files is not guaranteed on every device.",
  },
];

const RELATED = [
  { href: "/merge-pdf", name: "Merge PDF", desc: "Combine several PDF files into a single document." },
  { href: "/split-pdf", name: "Split PDF", desc: "Extract, delete or divide pages from a PDF." },
  { href: "/rotate-pdf", name: "Rotate PDF", desc: "Turn pages that were scanned or saved sideways." },
  { href: "/edit-pdf", name: "Edit PDF", desc: "Make changes to a PDF directly in your browser." },
  { href: "/page-numbers", name: "Add Page Numbers", desc: "Number the pages of a finished document." },
  { href: "/pdf-to-jpg", name: "PDF to JPG", desc: "Turn PDF pages into JPG images." },
  { href: "/jpg-to-pdf", name: "JPG to PDF", desc: "Put JPG images into a PDF file." },
  { href: "/pdf-to-word", name: "PDF to Word", desc: "Convert a PDF into an editable Word file." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": `${PAGE_URL}#webapp`,
      name: "Compress PDF - MyPDF",
      url: PAGE_URL,
      description: DESCRIPTION,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires a modern web browser with JavaScript enabled",
      inLanguage: "en",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "Target size in MB with preset buttons",
        "Auto mode that tries image recompression before page rendering",
        "Keep-text mode that recompresses embedded images only",
        "Maximum compression mode that rebuilds pages as images",
        "Optional grayscale conversion and a before-and-after size report",
      ],
      breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
    },
    {
      "@type": "FAQPage",
      "@id": `${PAGE_URL}#faq`,
      mainEntity: FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Compress PDF", item: PAGE_URL },
      ],
    },
  ],
};

const th = "border border-gray-300 bg-gray-100 px-3 py-2 text-left font-semibold text-gray-900";
const td = "border border-gray-300 px-3 py-2 align-top text-gray-800";

export default function CompressPdfPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="bg-gray-50 px-4 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mx-auto max-w-4xl text-sm text-gray-800">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="font-medium text-green-700 underline-offset-2 hover:underline">Home</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-gray-900">Compress PDF</li>
          </ol>
        </nav>
      </div>
      <CompressPdfClient>
        <article className="mx-auto mt-8 max-w-4xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
          <h2 className="text-2xl font-bold text-gray-900">Compress a PDF to a Target Size</h2>
          <p className="mt-3 leading-relaxed">
            This tool shrinks one PDF at a time and tries to meet a size in megabytes that you choose. It reports the original size, the new size and the method that was used.
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed">
            <li>Select one PDF from your device or drag it in.</li>
            <li>Enter a target size, or use the 5, 10, 15, 25 and 50 MB buttons.</li>
            <li>Pick a mode, and optionally tick grayscale.</li>
            <li>Press Compress PDF and watch the progress label and cancel button.</li>
            <li>Compare the sizes, then download the file and check it.</li>
          </ol>

          <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
              <h2 className="text-xl font-bold text-gray-900">Fit a scanned application under a 5 MB upload cap</h2>
              <p className="mt-3 leading-relaxed">For a 12 MB scan, try a target of 4.8 MB to leave some room for the portal?s size calculation. Review the output size before uploading, since a target may be out of reach at acceptable quality.</p>
              <p className="mt-3 leading-relaxed">Zoom into the smallest text and any identification numbers in the compressed copy. If it remains too large and the portal accepts multiple files, split the application into separately labeled PDFs.</p>
          </section>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">The Three Modes</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className={th}>Mode</th>
                  <th className={th}>Method</th>
                  <th className={th}>Text stays selectable</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={td}>Auto</td>
                  <td className={td}>Image recompression first, page rendering only if a target is set and missed</td>
                  <td className={td}>Usually, unless it switches</td>
                </tr>
                <tr>
                  <td className={td}>Keep text and vectors</td>
                  <td className={td}>Recompresses embedded images only</td>
                  <td className={td}>Yes</td>
                </tr>
                <tr>
                  <td className={td}>Maximum compression</td>
                  <td className={td}>Rebuilds each page as a compressed image</td>
                  <td className={td}>No</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">Settings and Limits</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className={th}>Item</th>
                  <th className={th}>Behavior</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={td}>Target size</td>
                  <td className={td}>Default 15 MB, entering 0 means one balanced pass with no target</td>
                </tr>
                <tr>
                  <td className={td}>Image recompression</td>
                  <td className={td}>Up to 7 passes, from quality 0.82 with a 3000 px longest side to 0.28 with 750 px</td>
                </tr>
                <tr>
                  <td className={td}>Pass without a target</td>
                  <td className={td}>Quality 0.62 with a 1900 px longest side</td>
                </tr>
                <tr>
                  <td className={td}>Images skipped</td>
                  <td className={td}>Under 20 KB, masks, CMYK JPEGs and unusual encodings</td>
                </tr>
                <tr>
                  <td className={td}>Image replaced only when</td>
                  <td className={td}>Result is smaller than 95% of the original image</td>
                </tr>
                <tr>
                  <td className={td}>Page rendering</td>
                  <td className={td}>Starts at 200 DPI and steps down to 50 DPI, with quality from 0.82 to 0.25</td>
                </tr>
                <tr>
                  <td className={td}>Page size cap</td>
                  <td className={td}>Longest canvas side 4200 px</td>
                </tr>
                <tr>
                  <td className={td}>No-target page rendering</td>
                  <td className={td}>Aims for 12% of the file size, at least 1 MB</td>
                </tr>
                <tr>
                  <td className={td}>Download name</td>
                  <td className={td}>Original name plus -compressed.pdf</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">How a Target Is Pursued</h2>
          <p className="mt-3 leading-relaxed">
            With a target, image recompression walks down its seven levels and stops as soon as the output fits. A file already under the target is still processed once at the gentlest level. Page rendering divides the remaining size budget across the pages left, so a late page can end up at lower quality than an early one.
          </p>
          <p className="mt-3 leading-relaxed">
            Example: a 40 MB scan with a 10 MB target in Auto mode runs Stage 1 passes first. If the result is still above 10 MB, Stage 2 renders the pages, and the smaller of the two outputs is kept. The page may still report that the result is above your target.
          </p>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">Tips</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed">
            <li>Text-heavy PDFs with few pictures may barely change.</li>
            <li>Inspect small print and photos after heavy compression.</li>
            <li>Close other tabs before compressing a very large file.</li>
          </ul>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">Troubleshooting Messages</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className={th}>Message on screen</th>
                  <th className={th}>What to try</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={td}>Please choose a PDF file (.pdf).</td>
                  <td className={td}>Select a file that ends in .pdf</td>
                </tr>
                <tr>
                  <td className={td}>We could not process this PDF. It may be damaged, password-protected, or too large for this device&rsquo;s memory. Try an unlocked copy, or try on a desktop browser.</td>
                  <td className={td}>Follow the suggestion in the message</td>
                </tr>
                <tr>
                  <td className={td}>Compression cancelled.</td>
                  <td className={td}>Start again when ready</td>
                </tr>
                <tr>
                  <td className={td}>This PDF could not be made smaller</td>
                  <td className={td}>The original was kept unchanged</td>
                </tr>
                <tr>
                  <td className={td}>Smaller, but above your target</td>
                  <td className={td}>Try Maximum compression, grayscale, or a higher target</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-5">
            {FAQS.map((faq) => (
              <div key={faq.question}>
                <h3 className="text-lg font-semibold text-gray-900">{faq.question}</h3>
                <p className="mt-1 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">Explore Related PDF and Image Tools</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {RELATED.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="rounded-xl border border-gray-200 p-4 transition hover:border-green-600 hover:bg-green-50"
              >
                <span className="block font-semibold text-gray-900">{tool.name}</span>
                <span className="mt-1 block text-sm text-gray-800">{tool.desc}</span>
              </Link>
            ))}
          </div>
        </article>
      </CompressPdfClient>
    </>
  );
}