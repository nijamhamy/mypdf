import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import RotatePdfClient from "./RotatePdfClient";

const SITE = siteConfig.url;
const SLUG = "rotate-pdf";
const PAGE_URL = `${SITE}/${SLUG}`;
// 56 characters including " | MyPDF.site"
const TITLE = "Rotate PDF Pages & Remove Pages Online Free | MyPDF.site";
// 150 characters
const DESCRIPTION =
    "Rotate PDF pages left, right or 180 degrees, fix odd or even pages, remove unwanted ones, and download a new PDF. Files are processed in your browser.";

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
            "The page states that the PDF is processed in your browser and is not uploaded to our server for this tool. Keep your original file as a backup.",
    },
    {
        question: "Does rotating a page reduce quality?",
        answer:
            "The tool sets each page display rotation in a new copy of the PDF, and text and images are not redrawn. The file is still rewritten on save, so its size may differ from the original, and other viewers may treat rotation settings differently. Check the result.",
    },
    {
        question: "How do I fix only every second page?",
        answer:
            "Use Odd pages right or Even pages right. Odd means pages 1, 3, 5 and so on, and even means 2, 4, 6. Each press adds another 90 degrees, so pressing Even pages right twice turns those pages upside down. Removed pages are skipped.",
    },
    {
        question: "Can I undo a rotation or removal?",
        answer:
            "Yes, before you create the file. Rotate a page the opposite way, use Restore on a removed page, or press Undo all changes to reset every rotation and bring back all removed pages. Page selection is not cleared by that button. Your original file is never modified.",
    },
    {
        question: "Why is the Apply button disabled?",
        answer:
            "The button needs at least one rotated or removed page, and at least one page must remain. If every page is removed, the tool shows a warning asking you to restore one.",
    },
    {
        question: "Can I rotate by an angle such as 45 degrees?",
        answer:
            "No. Rotation moves in 90-degree steps, and each page keeps a value of 0, 90, 180 or 270 degrees. Turning left from the original position shows 270 degrees. Password-protected files cannot be opened.",
    },
];

const RELATED = [
    { href: "/split-pdf", name: "Split PDF", desc: "Extract, delete or divide pages from a PDF." },
    { href: "/merge-pdf", name: "Merge PDF", desc: "Combine several PDF files into a single document." },
    { href: "/edit-pdf", name: "Edit PDF", desc: "Make changes to a PDF directly in your browser." },
    { href: "/compress-pdf", name: "Compress PDF", desc: "Try to reduce the size of a heavy PDF." },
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
            name: "Rotate PDF - MyPDF",
            url: PAGE_URL,
            description: DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            browserRequirements: "Requires a modern web browser with JavaScript enabled",
            inLanguage: "en",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Rotate single pages left or right in 90 degree steps",
                "Rotate all pages, odd pages, even pages or selected pages together",
                "Remove pages and restore them before saving",
                "Thumbnail preview with rotated and removed page counts",
                "Download the result as a new PDF",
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
                { "@type": "ListItem", position: 2, name: "Rotate PDF", item: PAGE_URL },
            ],
        },
    ],
};

const th = "border border-gray-300 bg-gray-100 px-3 py-2 text-left font-semibold text-gray-900";
const td = "border border-gray-300 px-3 py-2 align-top text-gray-800";

export default function RotatePdfPage() {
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
                            <Link href="/" className="font-medium text-teal-700 underline-offset-2 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Rotate PDF</li>
                    </ol>
                </nav>
            </div>
            <RotatePdfClient>
                <article className="mx-auto mt-8 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                    <h2 className="text-2xl font-bold text-gray-900">Rotate PDF Pages the Right Way Up</h2>
                    <p className="mt-3 leading-relaxed">
                        This tool opens one PDF and shows every page as a thumbnail. You can turn pages in 90 degree steps, remove pages, and see the effect before a new PDF is created.
                    </p>
                    <ol className="mt-4 list-decimal space-y-2 pl-6 leading-relaxed">
                        <li>Select one PDF from your device.</li>
                        <li>Rotate a page with the arrows under its thumbnail, or use the bulk buttons.</li>
                        <li>Select pages by clicking them, then rotate or remove the group.</li>
                        <li>Check the counts line showing rotated, removed and final pages.</li>
                        <li>Apply the changes, then open the downloaded file to check it.</li>
                    </ol>

                    <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-gray-900">Fix a single sideways scan in an otherwise upright file</h2>
                        <p className="mt-3 leading-relaxed">In a six-page scan with page 4 sideways, rotate the thumbnail for page 4 only. If page 6 is an unwanted blank scan, remove it before exporting.</p>
                        <p className="mt-3 leading-relaxed">Open the five-page download and check page 4 at normal reading size. Leave landscape drawings in their original orientation if their labels already read correctly.</p>
                    </section>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">What Each Control Does</h2>
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={th}>Control</th>
                                    <th className={th}>Scope</th>
                                    <th className={th}>Effect</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className={td}>Page arrows</td>
                                    <td className={td}>One page</td>
                                    <td className={td}>Turns that page 90 degrees left or right</td>
                                </tr>
                                <tr>
                                    <td className={td}>All left, All right, All 180&deg;</td>
                                    <td className={td}>Every page that is not removed</td>
                                    <td className={td}>Adds the turn to each page</td>
                                </tr>
                                <tr>
                                    <td className={td}>Odd pages right</td>
                                    <td className={td}>Pages 1, 3, 5 and so on</td>
                                    <td className={td}>Adds 90 degrees right</td>
                                </tr>
                                <tr>
                                    <td className={td}>Even pages right</td>
                                    <td className={td}>Pages 2, 4, 6 and so on</td>
                                    <td className={td}>Adds 90 degrees right</td>
                                </tr>
                                <tr>
                                    <td className={td}>Select all, none, odd, even</td>
                                    <td className={td}>Selection only</td>
                                    <td className={td}>Chooses pages for the Left, Right and Remove buttons</td>
                                </tr>
                                <tr>
                                    <td className={td}>Remove and Restore</td>
                                    <td className={td}>One page or selection</td>
                                    <td className={td}>Marks pages as removed and can bring them back</td>
                                </tr>
                                <tr>
                                    <td className={td}>Undo all changes</td>
                                    <td className={td}>Whole document</td>
                                    <td className={td}>Resets rotations and restores removed pages, leaving the selection as it is</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Reading Rotation Badges</h2>
                    <p className="mt-3 leading-relaxed">
                        A badge such as 90&deg; appears on any rotated page. Turning left from the original position shows 270&deg;, because values wrap around between 0 and 270. The chosen turn is added to whatever rotation the page already had in the file.
                    </p>
                    <p className="mt-3 leading-relaxed">
                        Example: a duplex scan has every second page upside down. Press Even pages right two times, and those pages show 180&deg; on their badges. The default download name is the original name plus -rotated, with .pdf added, and unsafe characters become underscores. The tool sets no file size or page cap of its own, so large files depend on your device and browser. Thumbnails are generated at a fixed preview size.
                    </p>

                    <h2 className="mt-10 text-2xl font-bold text-gray-900">Tips</h2>
                    <ul className="mt-3 list-disc space-y-2 pl-6 leading-relaxed">
                        <li>Remove pages in the same pass, since removed pages are skipped by bulk rotation.</li>
                        <li>Some viewers may display rotated pages differently, so test the file where you will use it.</li>
                        <li>If previews are missing, rotation can still be applied without seeing the pages, so check the downloaded file.</li>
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
                                    <td className={td}>Pick a real PDF file</td>
                                </tr>
                                <tr>
                                    <td className={td}>This PDF could not be opened. It may be damaged or password-protected. This tool cannot unlock protected PDFs.</td>
                                    <td className={td}>Try an unlocked or re-saved copy</td>
                                </tr>
                                <tr>
                                    <td className={td}>Page previews could not be generated. You can still rotate pages, but you will not see them.</td>
                                    <td className={td}>Rotate carefully, then check the result</td>
                                </tr>
                                <tr>
                                    <td className={td}>Rotate or remove at least one page to enable the button below.</td>
                                    <td className={td}>Make a change first</td>
                                </tr>
                                <tr>
                                    <td className={td}>You removed every page. Restore at least one page.</td>
                                    <td className={td}>Use Restore on any page</td>
                                </tr>
                                <tr>
                                    <td className={td}>The PDF could not be changed. It may be damaged, password-protected, or use features this tool cannot process. Try another file.</td>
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
                                className="rounded-xl border border-gray-200 p-4 transition hover:border-teal-600 hover:bg-teal-50"
                            >
                                <span className="block font-semibold text-gray-900">{tool.name}</span>
                                <span className="mt-1 block text-sm text-gray-800">{tool.desc}</span>
                            </Link>
                        ))}
                    </div>
                </article>
            </RotatePdfClient>
        </>
    );
}