import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import MergePdfClient from "./MergePdfClient";

const SITE = siteConfig.url;
const SLUG = "merge-pdf";
const PAGE_URL = `${SITE}/${SLUG}`;
const TITLE = "Merge PDF Files Online: Combine and Reorder | MyPDF.site"; // 56 chars
const DESCRIPTION =
    "Merge PDF files in your browser. Drag to reorder, pick pages with thumbnails or ranges like 1-3, 5, and download one PDF. Your files are not uploaded."; // 150 chars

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
        q: "Are my PDF files uploaded to a server?",
        a: "No. Each file is read and combined in your browser, and the selected documents are not sent to our server for merging. Very large files can use a lot of browser memory, so if the page slows down or fails, merge in smaller batches.",
    },
    {
        q: "Can I merge only some pages from each file?",
        a: "Yes. Type a range such as 1-3, 5 in the field beside a file, or open its page preview and click the pages you want. Leave the field blank to include every page. Selected pages always keep their original order inside that file, so typing 5, 1 does not move page 5 ahead of page 1.",
    },
    {
        q: "How do I change the order of the files?",
        a: "The numbered list is the order of the output. Drag a row, use the up and down arrows, or sort A–Z or Z–A. Sorting reads numbers naturally, so file 2 comes before file 10. Reverse flips the whole list.",
    },
    {
        q: "Can I merge password-protected PDFs?",
        a: "No. This tool does not remove passwords, and the merge engine cannot read encrypted files. Unlock the file in the program that created it, save a copy without the password, and add that copy instead.",
    },
    {
        q: "Will bookmarks, links and form fields survive the merge?",
        a: "Do not count on it. The tool copies page content into a new PDF, so document-level features such as bookmarks are not carried over, and links or fillable fields may not work the same way. Open the result and test anything that matters before you share it.",
    },
    {
        q: "Can I use this tool to extract pages from one PDF?",
        a: "Yes. Add a single PDF, select only the pages you want and merge. The output is a new, smaller PDF, and your original file is not changed. To cut a document into several parts, use Split PDF instead.",
    },
];

const related = [
    { href: "/split-pdf", name: "Split PDF", desc: "Cut one PDF into smaller files." },
    { href: "/compress-pdf", name: "Compress PDF", desc: "Shrink the merged file before emailing it." },
    { href: "/rotate-pdf", name: "Rotate PDF", desc: "Fix sideways pages before or after merging." },
    { href: "/page-numbers", name: "Page Numbers", desc: "Number the pages of the combined PDF." },
    { href: "/jpg-to-pdf", name: "JPG to PDF", desc: "Turn photos into a PDF you can merge." },
    { href: "/edit-pdf", name: "Edit PDF", desc: "Add text, shapes or notes to a PDF." },
    { href: "/pdf-to-jpg", name: "PDF to JPG", desc: "Save PDF pages as images." },
    { href: "/pdf-to-word", name: "PDF to Word", desc: "Convert a PDF into an editable document." },
];

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebApplication",
            "@id": `${PAGE_URL}#webapp`,
            name: "Merge PDF",
            url: PAGE_URL,
            description: DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any (web browser)",
            browserRequirements: "Requires JavaScript",
            inLanguage: "en",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Combine several PDF files into one document",
                "Reorder files by dragging, arrows, A–Z, Z–A or reverse",
                "Choose pages with a range such as 1-3, 5 or with page thumbnails",
                "Extract selected pages from a single PDF",
                "Merges in your browser without uploading files",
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
                { "@type": "ListItem", position: 2, name: "Merge PDF", item: PAGE_URL },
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
                            <Link href="/" className="font-medium text-red-800 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Merge PDF</li>
                    </ol>
                </nav>
            </div>

            <MergePdfClient>
                <article className="mx-auto mt-6 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                    <h2 className="text-2xl font-bold text-gray-900">How to merge PDF files into one document</h2>
                    <p className="mt-3 leading-relaxed">
                        This tool joins several PDF files into a single new PDF, and it also lets you leave out the pages you do not need. It
                        suits contracts with attachments, scanned chapters, application packs and reports built from separate parts. The files
                        are read and combined in your browser, and you can reorder everything before you save.
                    </p>
                    <ol className="mt-4 list-decimal space-y-1 pl-6 leading-relaxed">
                        <li>Add two or more PDF files, or one PDF if you only want to pull out some pages.</li>
                        <li>Put the files in the final order by dragging, using the arrows, or sorting by name.</li>
                        <li>Enter a page range such as 1-3, 5, or open the preview and click pages to include or exclude them.</li>
                        <li>Type a name for the output file and check the selected-page count on the Merge button.</li>
                        <li>Select Merge, download the PDF, and open it to check the order.</li>
                    </ol>

                    <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-gray-900">Combine a signed application with selected attachments</h2>
                        <p className="mt-3 leading-relaxed">Add a two-page signed application, an eight-page transcript and a one-page receipt. Leave the application and receipt selections blank and enter 2-4, 7 for the transcript. Put the application first, the transcript second and the receipt last.</p>
                        <p className="mt-3 leading-relaxed">The download should contain seven pages. Check that the receipt is page 7 and that the transcript excerpts appear in their original order.</p>
                    </section>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Choosing the order and the pages</h2>
                    <p className="mt-3 leading-relaxed">
                        The numbered list is exactly what the output will look like: file 1 first, then file 2, and so on. Within a file, the
                        pages you select are copied in their original order. The range field chooses pages but never reorders them, so if you
                        need page 5 before page 1, split the file into parts and place the parts in the order you want.
                    </p>
                    <p className="mt-3 leading-relaxed">
                        The range field and the thumbnails stay in sync. Clicking a thumbnail rewrites the range for you, for example 1-3, 5,
                        and selecting every page leaves the field blank, which means all pages. Page previews are optional. If thumbnails fail
                        to load, you can still type a range and merge.
                    </p>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Controls reference</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[520px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Control</th>
                                    <th className={thCls}>What it does</th>
                                    <th className={thCls}>Notes</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>Drag handle and arrows</td><td className={tdCls}>Moves a file up or down the list</td><td className={tdCls}>The output follows the list from top to bottom.</td></tr>
                                <tr><td className={tdCls}>A–Z, Z–A, Reverse</td><td className={tdCls}>Sorts by file name or flips the list</td><td className={tdCls}>Ignores capital letters and reads numbers naturally.</td></tr>
                                <tr><td className={tdCls}>Page range field</td><td className={tdCls}>Selects pages inside one file</td><td className={tdCls}>Example: 1-3, 5. Blank means all pages. Original order is kept.</td></tr>
                                <tr><td className={tdCls}>Preview arrow</td><td className={tdCls}>Opens page thumbnails</td><td className={tdCls}>Click a page to include or exclude it.</td></tr>
                                <tr><td className={tdCls}>Include all pages</td><td className={tdCls}>Selects every page in the file</td><td className={tdCls}>Clears the range field.</td></tr>
                                <tr><td className={tdCls}>Clear page selection</td><td className={tdCls}>Deselects every page in the file</td><td className={tdCls}>The file is skipped until you select pages again.</td></tr>
                                <tr><td className={tdCls}>File name</td><td className={tdCls}>Names the output PDF</td><td className={tdCls}>The .pdf ending is added. Characters such as / : * ? are replaced with an underscore.</td></tr>
                                <tr><td className={tdCls}>Merge button</td><td className={tdCls}>Creates the combined PDF</td><td className={tdCls}>Shows the total selected pages. Disabled if none are selected or a range has an error.</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Checking the merged file</h2>
                    <p className="mt-3 leading-relaxed">
                        When the merge finishes, the tool shows the page count and file size of the new PDF. Open the download and scroll
                        through it once to confirm the page order and that nothing is missing. Keep your original files until you have done
                        this, because the merge creates a new document and never edits the originals.
                    </p>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Troubleshooting</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[520px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Message or problem</th>
                                    <th className={thCls}>What to do</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>“…” is not a PDF</td><td className={tdCls}>Only .pdf files are accepted. Turn photos into a PDF with <Link href="/jpg-to-pdf" className="font-semibold text-red-800 underline">JPG to PDF</Link> first.</td></tr>
                                <tr><td className={tdCls}>File could not be read</td><td className={tdCls}>The PDF may be damaged or password-protected. Unlock it or save a fresh copy, then add it again.</td></tr>
                                <tr><td className={tdCls}>Enter page numbers from 1 to N</td><td className={tdCls}>The range is outside the file. Use numbers up to the page count, such as 1-3, 5. Merge stays disabled until it is fixed.</td></tr>
                                <tr><td className={tdCls}>Merge button is greyed out</td><td className={tdCls}>No pages are selected, or a range field shows an error.</td></tr>
                                <tr><td className={tdCls}>Page previews could not be generated</td><td className={tdCls}>You can still merge that file. Type a page range instead of using thumbnails.</td></tr>
                                <tr><td className={tdCls}>No pages were selected</td><td className={tdCls}>Select at least one page from at least one file.</td></tr>
                                <tr><td className={tdCls}>Merging failed</td><td className={tdCls}>One file may be damaged or use unsupported features. Merge the files one at a time to find it, or re-save it with Print to PDF.</td></tr>
                                <tr><td className={tdCls}>Slow or crashing with big files</td><td className={tdCls}>Merge in smaller batches, then merge the results. Use <Link href="/compress-pdf" className="font-semibold text-red-800 underline">Compress PDF</Link> afterwards to reduce size.</td></tr>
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
                                    className="block h-full rounded-xl border border-gray-200 p-3 hover:border-red-600 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                                >
                                    <span className="block font-semibold text-gray-900">{t.name}</span>
                                    <span className="mt-1 block text-xs text-gray-700">{t.desc}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </article>
            </MergePdfClient>
        </>
    );
}