import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import AddPageNumbersClient from "./AddPageNumbersClient";

const SITE = siteConfig.url;
const SLUG = "page-numbers";
const PAGE_URL = `${SITE}/${SLUG}`;
// 54 characters including " | MyPDF.site"
const TITLE = "Add Page Numbers to a PDF Online for Free | MyPDF.site";
// 152 characters
const DESCRIPTION =
    "Add page numbers to a PDF: choose position, number style, text format, start number and page range. Processed in your browser, not uploaded to a server.";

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
            "The page states that the PDF is processed in your browser and is not uploaded to our server. The numbers are drawn into a new copy that you download, and your original file is left as it is.",
    },
    {
        question: "What does N mean in Page 1 of N?",
        answer:
            "The total is not the page count of the file. It is the last number in the sequence that this run will print, calculated as the start number plus the number of numbered pages minus one. In a 10-page file with the first page skipped, the pages show Page 1 of 9 up to Page 9 of 9.",
    },
    {
        question: "How do I start numbering on page 3?",
        answer:
            "Type a range such as 3-12 in the pages box. Numbering counts only the pages that are numbered, so page 3 receives the start number, which is 1 unless you change it. Pages outside the range are left untouched.",
    },
    {
        question: "Can I use Roman numerals or letters?",
        answer:
            "Yes. The number style menu offers i, ii, iii, I, II, III, a, b, c and A, B, C. Letters continue after z with aa, ab and so on.",
    },
    {
        question: "Can I use text in other languages?",
        answer:
            "The tool draws text with built-in PDF fonts, and it removes characters outside basic Latin ranges from the label. A custom label in another script may therefore lose its letters. Test a short sample first.",
    },
    {
        question: "How does the book layout option work?",
        answer:
            "Turn on the mirror option. On even-numbered pages such as 2, 4 and 6, a left position moves to the right and a right position moves to the left. Centered positions stay where they are, and the preview shows page 1 only.",
    },
];

const RELATED = [
    { href: "/merge-pdf", name: "Merge PDF", desc: "Combine several PDF files into a single document." },
    { href: "/split-pdf", name: "Split PDF", desc: "Extract, delete or divide pages from a PDF." },
    { href: "/rotate-pdf", name: "Rotate PDF", desc: "Turn pages that were scanned or saved sideways." },
    { href: "/edit-pdf", name: "Edit PDF", desc: "Make changes to a PDF directly in your browser." },
    { href: "/compress-pdf", name: "Compress PDF", desc: "Try to reduce the size of a heavy PDF." },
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
            name: "Add Page Numbers - MyPDF",
            url: PAGE_URL,
            description: DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            browserRequirements: "Requires a modern web browser with JavaScript enabled",
            inLanguage: "en",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Six number positions with an optional book-layout mirror",
                "Arabic, Roman and letter number styles",
                "Preset or custom text with n and total placeholders",
                "Start number, page range and skip-first-page options",
                "Font, size, margin and color settings with a live preview",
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
                { "@type": "ListItem", position: 2, name: "Add Page Numbers", item: PAGE_URL },
            ],
        },
    ],
};

const th = "border border-gray-300 bg-gray-100 px-3 py-2 text-left font-semibold text-gray-900";
const td = "border border-gray-300 px-3 py-2 align-top text-gray-800";

export default function PageNumbersPage() {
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
                            <Link href="/" className="font-medium text-pink-700 underline-offset-2 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Add Page Numbers</li>
                    </ol>
                </nav>
            </div>
            <AddPageNumbersClient>
                <article className="mx-auto mt-8 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                    <h2 className="text-2xl font-bold text-gray-900">Add Page Numbers to a PDF</h2>
                    <p className="mt-3 leading-relaxed">
                        This tool opens one PDF and draws a number on each page you choose. A live preview of page 1 helps you check position, size and color before you create the file.
                    </p>
                    <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed">
                        <li>Select one PDF from your device.</li>
                        <li>Choose a position, number style and text format.</li>
                        <li>Set the start number, and optionally enter pages to number or skip the cover.</li>
                        <li>Adjust font, size, margin and color while watching the preview.</li>
                        <li>Name the file, click Add Page Numbers and check the download.</li>
                    </ol>

                    <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-gray-900">Number a report after its cover and contents pages</h2>
                        <p className="mt-3 leading-relaxed">For a 12-page report where the body starts on physical page 3, select pages 3?12 and start at 1. Choose a position away from the report?s existing footer.</p>
                        <p className="mt-3 leading-relaxed">Check that the first body page displays 1 and the last displays 10. Update the contents page separately if its references use the original numbering.</p>
                    </section>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Options and Defaults</h2>
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={th}>Option</th>
                                    <th className={th}>Choices</th>
                                    <th className={th}>Default</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className={td}>Position</td>
                                    <td className={td}>Top left, top center, top right, bottom left, bottom center, bottom right</td>
                                    <td className={td}>Bottom center</td>
                                </tr>
                                <tr>
                                    <td className={td}>Number style</td>
                                    <td className={td}>1, i, I, a, A</td>
                                    <td className={td}>1, 2, 3</td>
                                </tr>
                                <tr>
                                    <td className={td}>Text format</td>
                                    <td className={td}>1, Page 1, Page 1 of N, 1 / N, - 1 -, custom</td>
                                    <td className={td}>Page 1 of N</td>
                                </tr>
                                <tr>
                                    <td className={td}>Start number</td>
                                    <td className={td}>Whole number from 1 upward</td>
                                    <td className={td}>1</td>
                                </tr>
                                <tr>
                                    <td className={td}>Pages to number</td>
                                    <td className={td}>Ranges such as 2-10, 12</td>
                                    <td className={td}>Blank, meaning all</td>
                                </tr>
                                <tr>
                                    <td className={td}>Font</td>
                                    <td className={td}>Helvetica, Helvetica Bold, Times Roman, Times Bold, Courier</td>
                                    <td className={td}>Helvetica</td>
                                </tr>
                                <tr>
                                    <td className={td}>Size</td>
                                    <td className={td}>6 to 72 pt</td>
                                    <td className={td}>12</td>
                                </tr>
                                <tr>
                                    <td className={td}>Margin</td>
                                    <td className={td}>5 to 150 pt</td>
                                    <td className={td}>30</td>
                                </tr>
                                <tr>
                                    <td className={td}>Color</td>
                                    <td className={td}>Any color picker value</td>
                                    <td className={td}>#444444</td>
                                </tr>
                                <tr>
                                    <td className={td}>Output name</td>
                                    <td className={td}>Any text</td>
                                    <td className={td}>numbered</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">How the Counting Works</h2>
                    <p className="mt-3 leading-relaxed">
                        Numbering follows the pages that are numbered, not their position in the file. If you enter 5-10, page 5 receives the start number. The N in a format such as Page 1 of N is the last number of that sequence. A 10-page file with the first page skipped therefore shows Page 1 of 9 on page 2 and Page 9 of 9 on page 10. With a start number of 5 and all 10 pages numbered, the last label reads Page 14 of 14.
                    </p>
                    <p className="mt-3 leading-relaxed">
                        Custom text accepts the placeholders {"{n}"} and {"{total}"}. If the custom box is empty, only the number is printed. Characters outside basic Latin ranges are removed from labels, because the tool uses built-in PDF fonts.
                    </p>
                    <p className="mt-3 leading-relaxed">
                        The mirror option swaps left and right positions on even-numbered pages, such as 2, 4 and 6. This suits double-sided printing. Center positions are unchanged.
                    </p>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Practical Tips</h2>
                    <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed">
                        <li>Pick a color that contrasts with the page, since numbers are drawn on top of existing content.</li>
                        <li>Increase the margin if a number collides with a footer or a scanned border.</li>
                        <li>Pages that carry a rotation setting may place numbers differently than expected, so open the result and check.</li>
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
                                    <td className={td}>This PDF could not be read. It may be corrupted or password protected.</td>
                                    <td className={td}>Try another copy of the file</td>
                                </tr>
                                <tr>
                                    <td className={td}>Use pages from 1 to N, e.g. 1-3, 5.</td>
                                    <td className={td}>Fix the range so every number is inside the page count</td>
                                </tr>
                                <tr>
                                    <td className={td}>Failed to add page numbers. Please try again.</td>
                                    <td className={td}>Try again, or use a re-saved copy of the PDF</td>
                                </tr>
                                <tr>
                                    <td className={td}>Loading preview&hellip;</td>
                                    <td className={td}>Numbering can still run, but check the result afterwards</td>
                                </tr>
                                <tr>
                                    <td className={td}>0 of N pages will be numbered</td>
                                    <td className={td}>Enter a page range that includes at least one page</td>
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
                                className="rounded-xl border border-gray-200 p-4 transition hover:border-pink-600 hover:bg-pink-50"
                            >
                                <span className="block font-semibold text-gray-900">{tool.name}</span>
                                <span className="mt-1 block text-sm text-gray-800">{tool.desc}</span>
                            </Link>
                        ))}
                    </div>
                </article>
            </AddPageNumbersClient>
        </>
    );
}