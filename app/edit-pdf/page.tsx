import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import EditPdfClient from "./EditPdfClient";

const SITE = siteConfig.url;
const SLUG = "edit-pdf";
const PAGE_URL = `${SITE}/${SLUG}`;
// 60 characters including " | MyPDF.site"
const TITLE = "Edit PDF Online Free: Add Text, Highlight, Draw | MyPDF.site";
// 149 characters
const DESCRIPTION =
    "Edit a PDF online: change text, add text, highlight, cover details, draw shapes and insert images. Save in your browser with optional secure flatten.";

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
        question: "Is my PDF uploaded to a server when I edit it?",
        answer:
            "The page states that editing happens directly in your browser. Saving builds the new file on your device. Keep your original PDF as a backup in case you need to start again.",
    },
    {
        question: "Does Edit text really remove the original words?",
        answer:
            "No. The tool covers the original line with a patch whose color is sampled from the page, then places new text on top. The original text is covered, not deleted, so it may still exist inside the saved file unless you enable Secure flatten.",
    },
    {
        question: "What does Secure flatten do?",
        answer:
            "Secure flatten turns each page into an image before saving, so covered text is permanently removed. The trade-off is that text in the result is no longer selectable. The error message after a failed save also suggests this option.",
    },
    {
        question: "Can I add text in Arabic, Tamil or other languages?",
        answer:
            "Yes. Choose the font entry labelled Any language. Text that contains right-to-left characters is laid out right to left. Results depend on the characters available to your browser, so zoom in and check the saved file.",
    },
    {
        question: "Why can I not click existing text on some pages?",
        answer:
            "Edit text needs readable text on the page and does not work on rotated pages. Scanned pages that are only pictures usually have no text lines to click. Use Add text together with Whiteout instead.",
    },
    {
        question: "Which keyboard shortcuts work?",
        answer:
            "Ctrl or Cmd plus Z undoes, adding Shift redoes, and Ctrl or Cmd plus Y also redoes. Delete or Backspace removes the selected item, and Escape clears the selection. These do not trigger while you are typing in a box.",
    },
];

const RELATED = [
    { href: "/merge-pdf", name: "Merge PDF", desc: "Combine several PDF files into a single document." },
    { href: "/split-pdf", name: "Split PDF", desc: "Extract, delete or divide pages from a PDF." },
    { href: "/rotate-pdf", name: "Rotate PDF", desc: "Turn pages that were scanned or saved sideways." },
    { href: "/page-numbers", name: "Add Page Numbers", desc: "Number the pages of a finished document." },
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
            name: "Edit PDF - MyPDF",
            url: PAGE_URL,
            description: DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            browserRequirements: "Requires a modern web browser with JavaScript enabled",
            inLanguage: "en",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Edit existing text lines or add new text in several fonts",
                "Whiteout and highlight areas of a page",
                "Draw rectangles, ellipses, lines and freehand strokes",
                "Insert and resize images from your device",
                "Undo, redo and optional secure flatten when saving",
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
                { "@type": "ListItem", position: 2, name: "Edit PDF", item: PAGE_URL },
            ],
        },
    ],
};

const th = "border border-gray-300 bg-gray-100 px-3 py-2 text-left font-semibold text-gray-900";
const td = "border border-gray-300 px-3 py-2 align-top text-gray-800";

export default function EditPdfPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
            />
            <div className="bg-gray-50 px-3 pt-6 sm:px-6">
                <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl text-sm text-gray-800">
                    <ol className="flex flex-wrap items-center gap-2">
                        <li>
                            <Link href="/" className="font-medium text-orange-700 underline-offset-2 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Edit PDF</li>
                    </ol>
                </nav>
            </div>
            <EditPdfClient>
                <article className="mx-auto mt-8 max-w-7xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                    <h2 className="text-2xl font-bold text-gray-900">Edit a PDF Step by Step</h2>
                    <p className="mt-3 leading-relaxed">
                        This editor shows one page at a time with a toolbar above it. Everything you add is a separate item that you can select, move, restyle or delete before saving.
                    </p>
                    <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed">
                        <li>Select one PDF from your device.</li>
                        <li>Pick a tool, such as Add text, Highlight or Whiteout, and click or drag on the page.</li>
                        <li>Use Select to move items, and drag the corner handle to resize shapes and images.</li>
                        <li>Change pages with the arrows or the thumbnail strip, where a dot marks pages that have edits.</li>
                        <li>Tick Secure flatten if needed, name the file and press Save PDF.</li>
                    </ol>

                    <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-gray-900">Mark two changes on a floor plan for review</h2>
                        <p className="mt-3 leading-relaxed">Add an outline rectangle around the affected room and place a short numbered text note next to it. Keep the outline thin so underlying dimensions stay visible.</p>
                        <p className="mt-3 leading-relaxed">Check the saved PDF at full-page size and zoomed in. If you need to remove a confidential detail instead, use a dedicated redaction workflow that removes the underlying data.</p>
                    </section>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Tools at a Glance</h2>
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={th}>Tool</th>
                                    <th className={th}>What it does</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className={td}>Edit text</td>
                                    <td className={td}>Click a highlighted line, which is covered and replaced by editable text</td>
                                </tr>
                                <tr>
                                    <td className={td}>Add text</td>
                                    <td className={td}>Click where text should start, then type</td>
                                </tr>
                                <tr>
                                    <td className={td}>Whiteout</td>
                                    <td className={td}>Draws a solid cover in a color you choose</td>
                                </tr>
                                <tr>
                                    <td className={td}>Highlight</td>
                                    <td className={td}>Draws a colored block over an area</td>
                                </tr>
                                <tr>
                                    <td className={td}>Rectangle, Ellipse</td>
                                    <td className={td}>Shapes with optional fill, border, width and opacity</td>
                                </tr>
                                <tr>
                                    <td className={td}>Line, Draw</td>
                                    <td className={td}>Straight or freehand strokes</td>
                                </tr>
                                <tr>
                                    <td className={td}>Image</td>
                                    <td className={td}>Places a picture from your device in the middle of the page</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Limits and Settings</h2>
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={th}>Setting</th>
                                    <th className={th}>Value</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className={td}>Text size</td>
                                    <td className={td}>4 to 200, default 12</td>
                                </tr>
                                <tr>
                                    <td className={td}>Fonts</td>
                                    <td className={td}>Helvetica, Times, Courier, Any language</td>
                                </tr>
                                <tr>
                                    <td className={td}>Shape border width</td>
                                    <td className={td}>0 to 30</td>
                                </tr>
                                <tr>
                                    <td className={td}>Line and draw width</td>
                                    <td className={td}>1 to 30</td>
                                </tr>
                                <tr>
                                    <td className={td}>Opacity</td>
                                    <td className={td}>0.1 to 1</td>
                                </tr>
                                <tr>
                                    <td className={td}>Zoom</td>
                                    <td className={td}>30% to 300%, with a Fit button</td>
                                </tr>
                                <tr>
                                    <td className={td}>Undo history</td>
                                    <td className={td}>Up to 150 steps</td>
                                </tr>
                                <tr>
                                    <td className={td}>Inserted image</td>
                                    <td className={td}>Reduced so its longest side is at most 2000 pixels, stored as PNG</td>
                                </tr>
                                <tr>
                                    <td className={td}>Default file name</td>
                                    <td className={td}>Original name plus -edited</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">How Covering and Flattening Work</h2>
                    <p className="mt-3 leading-relaxed">
                        Whiteout, and the cover created by Edit text, sit on top of the page. Without Secure flatten, the original text is covered rather than deleted. With it, pages become images, so covered words are removed and text is no longer selectable. Use it for anything sensitive, then open the result and try selecting or searching for the covered words.
                    </p>
                    <p className="mt-3 leading-relaxed">
                        Edit text only offers lines on pages without rotation. Its patch color and text color are sampled from the page, so the match may look slightly different from the original font.
                    </p>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Tips</h2>
                    <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed">
                        <li>Zoom in before placing small text or lines.</li>
                        <li>Images keep their proportions when you resize them.</li>
                        <li>Very small drags of shapes are ignored, so drag a visible area.</li>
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
                                    <td className={td}>This PDF could not be opened. It may be corrupted or password protected.</td>
                                    <td className={td}>Try an unlocked or re-saved copy</td>
                                </tr>
                                <tr>
                                    <td className={td}>Edit text is not available on rotated pages. Use Add text with Whiteout instead.</td>
                                    <td className={td}>Follow the suggestion on that page</td>
                                </tr>
                                <tr>
                                    <td className={td}>Failed to save the PDF. Try Secure flatten or fewer edits.</td>
                                    <td className={td}>Tick Secure flatten or remove some edits, then save again</td>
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
                                className="rounded-xl border border-gray-200 p-4 transition hover:border-orange-500 hover:bg-orange-50"
                            >
                                <span className="block font-semibold text-gray-900">{tool.name}</span>
                                <span className="mt-1 block text-sm text-gray-800">{tool.desc}</span>
                            </Link>
                        ))}
                    </div>
                </article>
            </EditPdfClient>
        </>
    );
}