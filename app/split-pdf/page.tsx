import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import SplitPdfClient from "./SplitPdfClient";

const SITE = siteConfig.url;
const SLUG = "split-pdf";
const PAGE_URL = `${SITE}/${SLUG}`;
// 59 characters including " | MyPDF.site"
const TITLE = "Split PDF, Extract or Delete Pages Online Free | MyPDF.site";
// 152 characters
const DESCRIPTION =
  "Split a PDF online for free: extract or delete pages, split by ranges or every N pages, then download a PDF or ZIP. Files are processed in your browser.";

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
    question: "Is my PDF uploaded to a server when I split it?",
    answer:
      "The page states that the selected PDF is processed in your browser and is not uploaded to our server for this operation.",
  },
  {
    question: "What is the difference between Extract pages and Delete pages?",
    answer:
      "Both use the same thumbnails and page-number box. Extract copies the selected pages into a new PDF, while Delete removes them and keeps every other page. Delete refuses to run if all pages are selected.",
  },
  {
    question: "How do I create several PDFs in one run?",
    answer:
      "Use Split by ranges or Split every N pages. Ranges mode makes one PDF per comma-separated range, such as 1-3, 4-6, 8. Every-N mode divides the whole document into equal groups, and the last group may be smaller. More than one output is packed into a ZIP.",
  },
  {
    question: "Can I split a password-protected PDF?",
    answer:
      "No. The tool cannot decrypt protected documents, and a damaged or protected file produces a message saying it could not be opened. Load an unlocked copy instead.",
  },
  {
    question: "How are the output files named?",
    answer:
      "The name box starts as the original name plus -split. One result is saved as that name with .pdf. Several results use -part- and a zero-padded number, for example -part-01 when there are 10 to 99 files, bundled in a ZIP with the same base name. Slashes, colons, question marks and similar characters become underscores.",
  },
  {
    question: "Can page ranges overlap or be listed out of order?",
    answer:
      "The check rejects empty entries, numbers outside the page count, and reversed ranges such as 5-3. Overlaps like 1-5, 4-8 are not rejected, so a page may appear in more than one output. Outputs follow the order you typed, and unlisted pages are not exported.",
  },
];

const RELATED = [
  { href: "/merge-pdf", name: "Merge PDF", desc: "Combine several PDF files into a single document." },
  { href: "/rotate-pdf", name: "Rotate PDF", desc: "Turn pages that were scanned or saved sideways." },
  { href: "/compress-pdf", name: "Compress PDF", desc: "Try to reduce the size of a heavy PDF." },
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
      name: "Split PDF - MyPDF",
      url: PAGE_URL,
      description: DESCRIPTION,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires a modern web browser with JavaScript enabled",
      inLanguage: "en",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "Extract selected pages into a new PDF",
        "Delete selected pages and keep the rest",
        "Split by comma-separated page ranges",
        "Split every N pages into equal groups",
        "Preview the output plan and download a PDF or ZIP",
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
        { "@type": "ListItem", position: 2, name: "Split PDF", item: PAGE_URL },
      ],
    },
  ],
};

const th = "border border-gray-300 bg-gray-100 px-3 py-2 text-left font-semibold text-gray-900";
const td = "border border-gray-300 px-3 py-2 align-top text-gray-800";

export default function SplitPdfPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="bg-gray-50 px-4 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl text-sm text-gray-800">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="font-medium text-blue-700 underline-offset-2 hover:underline">Home</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-gray-900">Split PDF</li>
          </ol>
        </nav>
      </div>
      <SplitPdfClient>
        <article className="mx-auto mt-8 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
          <h2 className="text-2xl font-bold text-gray-900">How to Split a PDF With This Tool</h2>
          <p className="mt-3 leading-relaxed">
            This tool opens one PDF at a time and turns it into new files in four ways. An output preview lists each file before anything is created.
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed">
            <li>Select a single PDF from your device.</li>
            <li>Pick one of the four mode cards.</li>
            <li>Tick page thumbnails or type numbers such as 1-3, 5. In range mode, type comma-separated groups.</li>
            <li>Read the output preview and check the file count and page counts.</li>
            <li>Edit the file name if you wish, run it, and open the download to confirm the pages.</li>
          </ol>

          <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
              <h2 className="text-xl font-bold text-gray-900">Send a single invoice from a monthly statement bundle</h2>
              <p className="mt-3 leading-relaxed">If an invoice occupies pages 12?14 of a 30-page bundle, extract pages 12?14 as one PDF. The extracted file starts at page 1 in your PDF viewer even if the printed footer still says 12.</p>
              <p className="mt-3 leading-relaxed">Confirm that the download has three pages, then check the first and last pages for customer details or adjacent invoices before forwarding.</p>
          </section>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">What the Four Modes Do</h2>
          <p className="mt-3 leading-relaxed">
            Extract copies the selected pages into one PDF, in their original order. Delete keeps everything except the selected pages. Split by ranges creates one PDF per range, and Split every N pages divides the whole document into equal groups. Extract and Delete share the page grid; in Delete mode, selected thumbnails turn red and faded.
          </p>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">Settings, Limits and Naming</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className={th}>Item</th>
                  <th className={th}>Behavior in this tool</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={td}>Input</td>
                  <td className={td}>One file, accepted when its type is application/pdf or its name ends in .pdf</td>
                </tr>
                <tr>
                  <td className={td}>Range entry</td>
                  <td className={td}>A number or start-end pair within the page count, with no empty entries</td>
                </tr>
                <tr>
                  <td className={td}>Group size</td>
                  <td className={td}>1 to the page count; quick buttons for 1, 2, 5 and 10 when they fit</td>
                </tr>
                <tr>
                  <td className={td}>Default name</td>
                  <td className={td}>Original name without .pdf, plus -split</td>
                </tr>
                <tr>
                  <td className={td}>Several outputs</td>
                  <td className={td}>Named -part- plus a zero-padded number, in a ZIP stored without compression</td>
                </tr>
                <tr>
                  <td className={td}>Preview list</td>
                  <td className={td}>Shows the first 60 outputs; all planned files are still created</td>
                </tr>
                <tr>
                  <td className={td}>Size limit</td>
                  <td className={td}>No cap in the page itself; large files depend on device memory and browser</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 leading-relaxed">
            Example: a 12-page report.pdf split every 5 pages gives pages 1&ndash;5, 6&ndash;10 and 11&ndash;12. With the default name, they are report-split-part-1.pdf to report-split-part-3.pdf inside report-split.zip.
          </p>

          <h2 className="mt-10 text-2xl font-bold text-gray-900">Practical Tips</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed">
            <li>In range mode, unlisted pages are not exported, so use Delete mode to remove only a few pages.</li>
            <li>Pages are copied into a new document, so extras such as bookmarks may not carry over. Compare the result with the original.</li>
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
                  <td className={td}>Choose a PDF file (.pdf). Other file types are not supported.</td>
                  <td className={td}>Pick a real PDF, or export the document as PDF first</td>
                </tr>
                <tr>
                  <td className={td}>This PDF could not be opened. It may be damaged or password-protected. This tool cannot decrypt protected PDFs.</td>
                  <td className={td}>Try an unlocked or re-saved copy</td>
                </tr>
                <tr>
                  <td className={td}>Page previews could not be created, but page-range splitting may still work.</td>
                  <td className={td}>Type page numbers instead of clicking thumbnails</td>
                </tr>
                <tr>
                  <td className={td}>Enter pages from 1 to N, such as 1-3, 5.</td>
                  <td className={td}>Use numbers within the page count (N), separated by commas</td>
                </tr>
                <tr>
                  <td className={td}>You cannot delete every page. Keep at least one page.</td>
                  <td className={td}>Clear at least one page, or change mode</td>
                </tr>
                <tr>
                  <td className={td}>Enter ranges between 1 and N, such as 1-3, 4-6, 8. Avoid empty ranges.</td>
                  <td className={td}>Remove stray commas and write each range low to high</td>
                </tr>
                <tr>
                  <td className={td}>Could not split this PDF. It may be damaged, password-protected, or use features this browser tool cannot read.</td>
                  <td className={td}>Try an unlocked copy and check that a page is selected</td>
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
                className="rounded-xl border border-gray-200 p-4 transition hover:border-blue-600 hover:bg-blue-50"
              >
                <span className="block font-semibold text-gray-900">{tool.name}</span>
                <span className="mt-1 block text-sm text-gray-800">{tool.desc}</span>
              </Link>
            ))}
          </div>
        </article>
      </SplitPdfClient>
    </>
  );
}