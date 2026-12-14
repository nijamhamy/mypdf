import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import PdfToWordClient from "./PdfToWordClient";

const SITE = siteConfig.url;
const SLUG = "pdf-to-word";
const PAGE_URL = `${SITE}/${SLUG}`;
const TITLE = "PDF to Word Converter: Editable Text and OCR | MyPDF.site"; // 57 chars
const DESCRIPTION =
  "Convert PDF to Word (DOCX) in your browser. Choose editable text, OCR for scans in 40 languages, or page images. Pick pages first. Nothing is uploaded."; // 151 chars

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

const faqs = [
  {
    q: "Is my PDF uploaded to a server?",
    a: "No. The PDF is read and the Word file is built in your browser, and the PDF is not sent to our server. OCR may download language data the first time you use it. Very large PDFs can exceed browser memory, so convert fewer pages at a time if it fails.",
  },
  {
    q: "Which conversion method should I choose?",
    a: "Choose Editable text if you can select words in the PDF with your mouse. Choose Scanned PDF (OCR) if the pages are pictures of text, such as scans or photos. Choose Page images when the exact look matters more than editing, because each page becomes a picture in Word. If a PDF has almost no selectable text, the tool starts in OCR mode for you.",
  },
  {
    q: "Why does the Word file not look exactly like my PDF?",
    a: "Editable text mode rebuilds the document from text positions, so it estimates reading order, paragraphs, headings and bullet lists. Complex columns, borderless tables, merged cells, charts, vector art, footnotes and exact colors may not carry over. Compare the DOCX with the PDF, or use Page images to keep the appearance.",
  },
  {
    q: "Does OCR work for my language?",
    a: "OCR offers 40 languages, including Arabic, Tamil, Hindi, Bengali, Chinese, Japanese, Korean, Russian and many European languages. Pick the language the document is written in. For mixed text, leave Also recognize English on. Accuracy depends on scan quality, so proofread names and numbers.",
  },
  {
    q: "Why is the text garbled, for example with older Tamil or Hindi PDFs?",
    a: "Some older PDFs use legacy-encoded fonts that do not map to Unicode, so the extracted letters come out wrong. The tool warns you when it spots this. Run OCR with the document language, such as Tamil, or use Page images to keep the original look.",
  },
  {
    q: "Can I convert only some pages?",
    a: "Yes. Click thumbnails to select pages, or type a range such as 1-3, 5. The highlighted pages are converted in their original order, and only one PDF can be opened at a time. Password-protected PDFs cannot be opened by this tool.",
  },
];

const related = [
  { href: "/pdf-converter", name: "PDF Converter", desc: "Convert between PDF and other formats." },
  { href: "/pdf-to-jpg", name: "PDF to JPG", desc: "Save PDF pages as images." },
  { href: "/jpg-to-pdf", name: "JPG to PDF", desc: "Turn images into a PDF." },
  { href: "/edit-pdf", name: "Edit PDF", desc: "Add text, shapes or notes to a PDF." },
  { href: "/split-pdf", name: "Split PDF", desc: "Extract the pages you want first." },
  { href: "/merge-pdf", name: "Merge PDF", desc: "Combine several PDFs into one file." },
  { href: "/compress-pdf", name: "Compress PDF", desc: "Make a large PDF smaller." },
  { href: "/rotate-pdf", name: "Rotate PDF", desc: "Fix sideways pages before converting." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": `${PAGE_URL}#webapp`,
      name: "PDF to Word Converter",
      url: PAGE_URL,
      description: DESCRIPTION,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any (web browser)",
      browserRequirements: "Requires JavaScript",
      inLanguage: "en",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "Editable text mode with headings, bullet lists, bordered tables and embedded images",
        "OCR for scanned PDFs in 40 languages, including right-to-left scripts",
        "Page images mode that keeps the look of each page",
        "Select pages with thumbnails or a range such as 1-3, 5",
        "Converts in your browser without uploading the PDF",
      ],
      breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
    },
    {
      "@type": "FAQPage",
      "@id": `${PAGE_URL}#faq`,
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "PDF to Word", item: PAGE_URL },
      ],
    },
  ],
};

const thCls = "border-b border-gray-200 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-900";
const tdCls = "border-b border-gray-100 px-3 py-2 align-top text-gray-800";

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="bg-gray-50 px-4 pt-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl text-sm text-gray-700">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="font-medium text-sky-800 hover:underline">Home</Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-gray-900">PDF to Word</li>
          </ol>
        </nav>
      </div>

      <PdfToWordClient>
        <article className="mx-auto mt-6 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
          <h2 className="text-2xl font-bold text-gray-900">How to convert a PDF to a Word document</h2>
          <p className="mt-3 leading-relaxed">
            This tool turns the pages you select from a PDF into a .docx file you can edit in Word or any compatible editor. It
            has three methods, because a PDF made from a Word file, a scanned letter and a designed brochure each need a different
            approach. Everything runs in your browser.
          </p>
          <ol className="mt-4 list-decimal space-y-1 pl-6 leading-relaxed">
            <li>Choose one PDF. The page count and size appear once it opens.</li>
            <li>Pick Editable text, Scanned PDF (OCR) or Page images.</li>
            <li>Select pages with the thumbnails or a range such as 1-3, 5.</li>
            <li>Review the settings, type an output name and select Convert.</li>
            <li>Open the DOCX and compare it with the PDF before you rely on it.</li>
          </ol>

          <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
              <h2 className="text-xl font-bold text-gray-900">Recover an editable paragraph from a scanned letter</h2>
              <p className="mt-3 leading-relaxed">If you cannot select text in the original, choose Scanned PDF (OCR) and select the language used in the letter. Open the DOCX and compare names, dates and amounts with the scan.</p>
              <p className="mt-3 leading-relaxed">If you only need a visually faithful copy inside Word, choose Page images. That keeps the scan as a page image.</p>
          </section>

          <h2 className="mt-8 text-2xl font-bold text-gray-900">Choosing a conversion method</h2>
          <p className="mt-3 leading-relaxed">
            The tool checks the first three pages when the file opens. If they hold very little selectable text, it starts in OCR
            mode. You can change the method at any time.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={thCls}>Method</th>
                  <th className={thCls}>Use it when</th>
                  <th className={thCls}>What you get</th>
                  <th className={thCls}>Limits</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className={tdCls}>Editable text</td><td className={tdCls}>You can select words in the PDF</td><td className={tdCls}>Paragraphs, headings, bullet lists, bordered tables and embedded images</td><td className={tdCls}>Layout is rebuilt and can differ from the PDF.</td></tr>
                <tr><td className={tdCls}>Scanned PDF (OCR)</td><td className={tdCls}>Pages are scans or photos of text</td><td className={tdCls}>Recognized text as paragraphs</td><td className={tdCls}>No tables or images. Accuracy depends on scan quality.</td></tr>
                <tr><td className={tdCls}>Page images</td><td className={tdCls}>The exact look matters most</td><td className={tdCls}>Each page as a picture on its own Word page</td><td className={tdCls}>Not editable or searchable, and the file can be large.</td></tr>
              </tbody>
            </table>
          </div>

          <h2 className="mt-8 text-2xl font-bold text-gray-900">Settings in editable text mode</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={thCls}>Setting</th>
                  <th className={thCls}>Default</th>
                  <th className={thCls}>Effect</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className={tdCls}>Detect bordered tables</td><td className={tdCls}>On</td><td className={tdCls}>Finds tables drawn with ruled lines. Borderless tables are not detected.</td></tr>
                <tr><td className={tdCls}>Include embedded images</td><td className={tdCls}>On</td><td className={tdCls}>Places pictures found on the page into the Word file.</td></tr>
                <tr><td className={tdCls}>Infer headings</td><td className={tdCls}>On</td><td className={tdCls}>Text clearly larger than the body text becomes Heading 1, 2 or 3.</td></tr>
                <tr><td className={tdCls}>Keep original line breaks</td><td className={tdCls}>Off</td><td className={tdCls}>Stops lines from being joined into paragraphs.</td></tr>
                <tr><td className={tdCls}>Omit standalone page numbers</td><td className={tdCls}>Off</td><td className={tdCls}>Drops lines such as 3, Page 3 or 3 of 10 near the top or bottom of a page.</td></tr>
                <tr><td className={tdCls}>New Word page per source page</td><td className={tdCls}>On</td><td className={tdCls}>Starts each PDF page on a new page. The Word page size follows the PDF.</td></tr>
                <tr><td className={tdCls}>Font matching</td><td className={tdCls}>Smart</td><td className={tdCls}>Smart picks a suitable font for Arabic, Indic, Thai and CJK text. The other option tries the PDF&rsquo;s own font names.</td></tr>
                <tr><td className={tdCls}>Default font for Latin text</td><td className={tdCls}>Calibri</td><td className={tdCls}>Calibri, Arial, Times New Roman, Georgia or Verdana.</td></tr>
              </tbody>
            </table>
          </div>

          <h2 className="mt-8 text-2xl font-bold text-gray-900">Scanned PDFs and other languages</h2>
          <p className="mt-3 leading-relaxed">
            OCR reads the picture of each page with a recognition engine that runs in your browser. The first run may download
            language data, so it can start slowly. Choose the language of the document, and for languages other than English
            keep Also recognize English on if numbers or names appear in Latin letters. Arabic, Persian, Urdu and Hebrew are
            written into Word as right-to-left paragraphs. OCR is not a verified transcription, so proofread the result.
          </p>

          <h2 className="mt-8 text-2xl font-bold text-gray-900">Troubleshooting</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={thCls}>Message or problem</th>
                  <th className={thCls}>What to do</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className={tdCls}>Choose a PDF file (.pdf)</td><td className={tdCls}>Only PDFs are accepted, one at a time.</td></tr>
                <tr><td className={tdCls}>This PDF could not be opened</td><td className={tdCls}>The file may be damaged or password-protected. Remove the password in the program that created it and try again.</td></tr>
                <tr><td className={tdCls}>This PDF has little selectable text</td><td className={tdCls}>OCR was chosen for you. Confirm the language and review the result.</td></tr>
                <tr><td className={tdCls}>Legacy-encoded text may be present</td><td className={tdCls}>Use Try Tamil OCR, Choose OCR language or Use page images.</td></tr>
                <tr><td className={tdCls}>No selectable text or supported images were found</td><td className={tdCls}>The PDF is probably a scan. Use OCR, or Page images to keep the look.</td></tr>
                <tr><td className={tdCls}>No text was recognized</td><td className={tdCls}>Check the language and scan quality, or use Page images.</td></tr>
                <tr><td className={tdCls}>Conversion failed</td><td className={tdCls}>Try fewer pages or another method. Large files can exceed browser memory.</td></tr>
                <tr><td className={tdCls}>Wrong letters after OCR</td><td className={tdCls}>Select the correct document language. Turn on Also recognize English for mixed text.</td></tr>
                <tr><td className={tdCls}>Tables are missing</td><td className={tdCls}>Only tables with ruled borders are detected. For others, use Page images.</td></tr>
                <tr><td className={tdCls}>Convert button is greyed out</td><td className={tdCls}>No pages are selected, or the page range has an error.</td></tr>
              </tbody>
            </table>
          </div>

          <h2 className="mt-8 text-2xl font-bold text-gray-900">Frequently asked questions</h2>
          <div className="mt-3 space-y-4">
            {faqs.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold text-gray-900">{f.q}</h3>
                <p className="mt-1 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-8 text-2xl font-bold text-gray-900">Explore Related PDF and Image Tools</h2>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((t) => (
              <li key={t.href}>
                <Link
                  href={t.href}
                  className="block h-full rounded-xl border border-gray-200 p-3 hover:border-sky-600 hover:bg-sky-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                >
                  <span className="block font-semibold text-gray-900">{t.name}</span>
                  <span className="mt-1 block text-xs text-gray-700">{t.desc}</span>
                </Link>
              </li>
            ))}
          </ul>
        </article>
      </PdfToWordClient>
    </>
  );
}