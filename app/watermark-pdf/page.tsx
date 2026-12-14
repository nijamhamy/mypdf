import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import WatermarkPdfClient from "./WatermarkPdfClient";

const SITE = siteConfig.url;
const SLUG = "watermark-pdf";
const PAGE_URL = `${SITE}/${SLUG}`;
// 55 characters including " | MyPDF.site"
const TITLE = "Add Watermark to PDF Online: Text or Image | MyPDF.site";
// 146 characters
const DESCRIPTION =
    "Add a text or image watermark to a PDF: set opacity, rotation, position, tiling and page range. Files are processed in your browser, not uploaded.";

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
            "The page states that the PDF and any watermark image are processed in your browser and are not uploaded to our server for this tool. Keep your original file as a backup.",
    },
    {
        question: "Can I watermark in Tamil, Arabic or other scripts?",
        answer:
            "The built-in PDF fonts cover basic Latin characters only, so other letters are skipped and a warning appears under the text box. Create an image of your text, for example with a design tool, and add it as an image watermark instead.",
    },
    {
        question: "What do the page, total and date tokens do?",
        answer:
            "In text mode you can type {page} for the current page number, {total} for the number of pages in the whole document, and {date} for the date from your browser, shown in your local format. The tokens are not case sensitive, and the preview uses page 1.",
    },
    {
        question: "Why do I only get one mark when tiling is on?",
        answer:
            "If the size, spacing and page area would produce more than 600 copies, the tool falls back to a single mark. Because the position grid is hidden while tiling is on, that single mark uses the last chosen position. Increase the spacing or the size, or turn tiling off.",
    },
    {
        question: "Does a watermark protect my PDF?",
        answer:
            "No. The tool adds a visible mark to a copy of your PDF. It does not encrypt the file, prevent copying, or guarantee that the mark cannot be removed, so do not rely on it as the only protection for sensitive documents.",
    },
    {
        question: "How do I leave the cover page unmarked?",
        answer:
            "Choose Custom range and type the pages you want, for example 2-10. Odd pages and Even pages are also available. The line under the options shows how many pages will be watermarked, and an empty custom range keeps the button disabled.",
    },
];

const RELATED = [
    { href: "/merge-pdf", name: "Merge PDF", desc: "Combine several PDF files into a single document." },
    { href: "/split-pdf", name: "Split PDF", desc: "Extract, delete or divide pages from a PDF." },
    { href: "/rotate-pdf", name: "Rotate PDF", desc: "Turn pages that were scanned or saved sideways." },
    { href: "/edit-pdf", name: "Edit PDF", desc: "Make changes to a PDF directly in your browser." },
    { href: "/page-numbers", name: "Add Page Numbers", desc: "Number the pages of a finished document." },
    { href: "/compress-pdf", name: "Compress PDF", desc: "Try to reduce the size of a heavy PDF." },
    { href: "/pdf-to-jpg", name: "PDF to JPG", desc: "Turn PDF pages into JPG images." },
    { href: "/jpg-to-pdf", name: "JPG to PDF", desc: "Put JPG images into a PDF file." },
];

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebApplication",
            "@id": `${PAGE_URL}#webapp`,
            name: "Watermark PDF - MyPDF",
            url: PAGE_URL,
            description: DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            browserRequirements: "Requires a modern web browser with JavaScript enabled",
            inLanguage: "en",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Text watermark with page, total and date tokens",
                "PNG or JPG image watermark with adjustable width",
                "Opacity, rotation and nine position choices",
                "Tiling across the page with adjustable spacing",
                "All, odd, even or custom page selection with a live preview",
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
                { "@type": "ListItem", position: 2, name: "Watermark PDF", item: PAGE_URL },
            ],
        },
    ],
};

const th = "border border-gray-300 bg-gray-100 px-3 py-2 text-left font-semibold text-gray-900";
const td = "border border-gray-300 px-3 py-2 align-top text-gray-800";

export default function WatermarkPdfPage() {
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
                            <Link href="/" className="font-medium text-indigo-700 underline-offset-2 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Watermark PDF</li>
                    </ol>
                </nav>
            </div>
            <WatermarkPdfClient>
                <article className="mx-auto mt-8 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                    <h2 className="text-2xl font-bold text-gray-900">How to Watermark a PDF</h2>
                    <p className="mt-3 leading-relaxed">
                        This tool opens one PDF, stamps a text or image mark on the pages you choose, and shows a live preview of page 1 before you create the new file.
                    </p>
                    <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed">
                        <li>Select one PDF from your device.</li>
                        <li>Choose Text watermark or Image watermark and set its content.</li>
                        <li>Adjust opacity, rotation and position, or turn on tiling.</li>
                        <li>Pick all, odd, even or custom pages and check the preview.</li>
                        <li>Name the file, press Add watermark and check the download.</li>
                    </ol>

                    <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-gray-900">Mark an unapproved document as a draft</h2>
                        <p className="mt-3 leading-relaxed">Apply a text watermark reading DRAFT to all pages of the review copy. Start with low opacity and preview a page with dense text before saving.</p>
                        <p className="mt-3 leading-relaxed">Open the exported PDF and check both a mostly blank page and a page with a chart. Increase the contrast if the watermark disappears over the chart, and keep the unstamped original for final release.</p>
                    </section>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Options and Defaults</h2>
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={th}>Option</th>
                                    <th className={th}>Range or default</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className={td}>Text</td>
                                    <td className={td}>Default CONFIDENTIAL, with optional tokens {"{page}"}, {"{total}"} and {"{date}"}</td>
                                </tr>
                                <tr>
                                    <td className={td}>Font</td>
                                    <td className={td}>Helvetica Bold by default, plus Helvetica, Times Bold, Times Roman and Courier Bold</td>
                                </tr>
                                <tr>
                                    <td className={td}>Text size</td>
                                    <td className={td}>10 to 200 pt, default 60</td>
                                </tr>
                                <tr>
                                    <td className={td}>Color</td>
                                    <td className={td}>Default #888888</td>
                                </tr>
                                <tr>
                                    <td className={td}>Image</td>
                                    <td className={td}>PNG or JPG, width 5% to 100% of page width, default 40%</td>
                                </tr>
                                <tr>
                                    <td className={td}>Opacity</td>
                                    <td className={td}>5% to 100%, default 35%</td>
                                </tr>
                                <tr>
                                    <td className={td}>Rotation</td>
                                    <td className={td}>-180 to 180 degrees, default 45, with shortcuts for 0, 45, -45 and 90</td>
                                </tr>
                                <tr>
                                    <td className={td}>Position</td>
                                    <td className={td}>Nine spots, default center, with an edge margin of 0 to 150 pt, default 30</td>
                                </tr>
                                <tr>
                                    <td className={td}>Tiling</td>
                                    <td className={td}>Spacing 0% to 300%, default 60%, limited to 600 copies per page</td>
                                </tr>
                                <tr>
                                    <td className={td}>Pages</td>
                                    <td className={td}>All, odd, even or a custom range</td>
                                </tr>
                                <tr>
                                    <td className={td}>Default file name</td>
                                    <td className={td}>Original name plus -watermarked</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Behavior Worth Knowing</h2>
                    <p className="mt-3 leading-relaxed">
                        Rotation applies to image watermarks too, so a logo starts at 45 degrees until you press the 0 shortcut. Odd pages means pages 1, 3, 5 and so on. The {"{total}"} token is the page count of the whole file, not the number of watermarked pages.
                    </p>
                    <p className="mt-3 leading-relaxed">
                        Positions and sizes are calculated from each page size as reported by the PDF. Pages that carry their own rotation setting may show the mark in an unexpected place, so open the result and check. The preview is an approximation, and fonts and spacing can differ slightly.
                    </p>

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
                                    <td className={td}>Pick a PDF file</td>
                                </tr>
                                <tr>
                                    <td className={td}>This PDF could not be opened. It may be damaged or password-protected. This tool cannot unlock protected PDFs.</td>
                                    <td className={td}>Try an unlocked copy</td>
                                </tr>
                                <tr>
                                    <td className={td}>Choose a PNG or JPG image for the watermark.</td>
                                    <td className={td}>Use a PNG or JPG file</td>
                                </tr>
                                <tr>
                                    <td className={td}>That image could not be read. Try a different PNG or JPG file.</td>
                                    <td className={td}>Try another image</td>
                                </tr>
                                <tr>
                                    <td className={td}>Some characters (for example Tamil or Arabic letters) are not supported by the PDF built-in fonts and will be skipped.</td>
                                    <td className={td}>Use an image watermark</td>
                                </tr>
                                <tr>
                                    <td className={td}>Enter valid pages from 1 to N, such as 1-3, 5.</td>
                                    <td className={td}>Fix the custom range</td>
                                </tr>
                                <tr>
                                    <td className={td}>The watermark could not be added. The PDF may be damaged, password-protected, or use features this tool cannot process. Try another file.</td>
                                    <td className={td}>Try another copy of the file</td>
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
                                className="rounded-xl border border-gray-200 p-4 transition hover:border-indigo-600 hover:bg-indigo-50"
                            >
                                <span className="block font-semibold text-gray-900">{tool.name}</span>
                                <span className="mt-1 block text-sm text-gray-800">{tool.desc}</span>
                            </Link>
                        ))}
                    </div>
                </article>
            </WatermarkPdfClient>
        </>
    );
}