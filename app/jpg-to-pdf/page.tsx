import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import JpgToPdfClient from "./JpgToPdfClient";

const SITE = siteConfig.url;
const SLUG = "jpg-to-pdf";
const PAGE_URL = `${SITE}/${SLUG}`;
const TITLE = "JPG to PDF Converter with Target File Size | MyPDF.site"; // 55 chars
const DESCRIPTION =
    "Convert JPG, PNG, WebP, GIF, BMP or AVIF images to one PDF in your browser. Reorder, rotate, set page size and a target size in MB. Nothing is uploaded."; // 152 chars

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
        q: "Are my images uploaded to a server?",
        a: "No. The images are read, resized and combined into a PDF in your browser, and they are not sent to our server. Many large photos at once can use a lot of browser memory, so convert in smaller batches if the page slows down or fails.",
    },
    {
        q: "Which image formats and how many images can I use?",
        a: "You can add up to 100 images per PDF in JPG, PNG, WebP, GIF, BMP or AVIF format. Animated files are drawn as a single still picture. HEIC photos are not on the supported list, so convert them to JPG first.",
    },
    {
        q: "How does the target file size work?",
        a: "Choose Target size, then enter a value from 0.1 to 500 MB. The tool shares that budget between the images by their pixel area, resizes each one to at most 220 DPI at its printed size, and lowers JPEG quality or resolution as needed, with up to four passes. A JPG that already fits is kept unchanged. It is a target, not a guarantee, and the tool tells you if the PDF ends up above it.",
    },
    {
        q: "Which quality option should I choose?",
        a: "Use Target size when a site or email limits the file size. Original quality embeds JPG and PNG files unchanged when you have not rotated them or used grayscale. High, Medium and Low shrink the longest side to 3500, 2400 or 1600 pixels and save JPEG at 90%, 72% or 50% quality.",
    },
    {
        q: "Why do transparent PNG images get a white background?",
        a: "In Target size and the High, Medium and Low presets, every picture is redrawn as a JPEG on white, which cannot hold transparency. Original quality keeps PNG transparency, because an unrotated PNG is embedded as it is.",
    },
    {
        q: "What does the Fit to image page size do?",
        a: "Each page takes the exact size of its image, counting one pixel as one point. A 4000-pixel-wide photo therefore becomes a page about 55 inches wide. Choose A4, US Letter or US Legal if you plan to print the PDF.",
    },
];

const related = [
    { href: "/pdf-to-jpg", name: "PDF to JPG", desc: "Turn PDF pages back into images." },
    { href: "/merge-pdf", name: "Merge PDF", desc: "Combine this PDF with other PDFs." },
    { href: "/compress-pdf", name: "Compress PDF", desc: "Make a PDF smaller after converting." },
    { href: "/rotate-pdf", name: "Rotate PDF", desc: "Turn whole pages in a finished PDF." },
    { href: "/image-sheet", name: "Image Sheet", desc: "Print several copies of one image." },
    { href: "/edit-pdf", name: "Edit PDF", desc: "Add text, shapes or notes to a PDF." },
    { href: "/page-numbers", name: "Page Numbers", desc: "Number the pages of your new PDF." },
    { href: "/pdf-converter", name: "PDF Converter", desc: "Convert between PDF and other formats." },
];

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebApplication",
            "@id": `${PAGE_URL}#webapp`,
            name: "JPG to PDF Converter",
            url: PAGE_URL,
            description: DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any (web browser)",
            browserRequirements: "Requires JavaScript",
            inLanguage: "en",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Combine up to 100 JPG, PNG, WebP, GIF, BMP or AVIF images into one PDF",
                "Reorder by dragging or sorting, rotate, duplicate and remove images",
                "Fit to image, A4, US Letter or US Legal pages with margins and fit options",
                "Target file size from 0.1 to 500 MB, or fixed quality presets",
                "Converts in your browser without uploading images",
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
                { "@type": "ListItem", position: 2, name: "JPG to PDF", item: PAGE_URL },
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
                            <Link href="/" className="font-medium text-purple-800 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">JPG to PDF</li>
                    </ol>
                </nav>
            </div>

            <JpgToPdfClient>
                <article className="mx-auto mt-6 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                    <h2 className="text-2xl font-bold text-gray-900">How to convert images to one PDF</h2>
                    <p className="mt-3 leading-relaxed">
                        This tool places each image on its own page and joins them into a single PDF. It is handy for scanned forms, receipts,
                        photos of documents and any upload that asks for one PDF under a size limit. The conversion happens in your browser,
                        and you can set the page layout and the output size before you save.
                    </p>
                    <ol className="mt-4 list-decimal space-y-1 pl-6 leading-relaxed">
                        <li>Select or drop up to 100 images in JPG, PNG, WebP, GIF, BMP or AVIF format.</li>
                        <li>Drag the images into order, and rotate, duplicate or remove any of them.</li>
                        <li>Choose the page size, orientation, margin and image fit.</li>
                        <li>Pick Target size and enter a value such as 10 or 15 MB, or choose a fixed quality.</li>
                        <li>Select Convert, then download the PDF and check the pages.</li>
                    </ol>

                    <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-gray-900">Turn phone photos of receipts into a reimbursement packet</h2>
                        <p className="mt-3 leading-relaxed">Put the photos in transaction order and choose the paper size the recipient expects, such as A4 or US Letter. Use a fit option that keeps the whole image visible so narrow receipts keep their outer edges.</p>
                        <p className="mt-3 leading-relaxed">Check each receipt?s total and date in the finished PDF. Rotate or retake dark or sideways photos before exporting if the details are difficult to read.</p>
                    </section>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Page size, margins and fit</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[520px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Setting</th>
                                    <th className={thCls}>Options</th>
                                    <th className={thCls}>Notes</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>Page size</td><td className={tdCls}>Fit to image, A4, US Letter, US Legal</td><td className={tdCls}>Fit to image makes each page as large as its picture, at one pixel per point.</td></tr>
                                <tr><td className={tdCls}>Orientation</td><td className={tdCls}>Auto, Portrait, Landscape</td><td className={tdCls}>Auto turns a page sideways when the image is wider than it is tall. Not used with Fit to image.</td></tr>
                                <tr><td className={tdCls}>Margin</td><td className={tdCls}>None, Small, Medium, Large</td><td className={tdCls}>20, 40 and 70 points, about 7, 14 and 25 mm.</td></tr>
                                <tr><td className={tdCls}>Image fit</td><td className={tdCls}>Fit inside page, Fill page</td><td className={tdCls}>Fill page covers the page area and crops the edges.</td></tr>
                                <tr><td className={tdCls}>Grayscale</td><td className={tdCls}>Off or on</td><td className={tdCls}>Removes color for a smaller file.</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Output size and quality</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[520px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Option</th>
                                    <th className={thCls}>What it does</th>
                                    <th className={thCls}>Best for</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>Target size (MB)</td><td className={tdCls}>Resizes and re-encodes to fit 0.1 to 500 MB. Starts at 15 MB.</td><td className={tdCls}>Upload and email size limits</td></tr>
                                <tr><td className={tdCls}>Original quality</td><td className={tdCls}>Embeds JPG and PNG files unchanged unless rotated or grayscale</td><td className={tdCls}>Archiving and printing</td></tr>
                                <tr><td className={tdCls}>High</td><td className={tdCls}>Longest side up to 3500 px, JPEG quality 90%</td><td className={tdCls}>Good photos at a smaller size</td></tr>
                                <tr><td className={tdCls}>Medium</td><td className={tdCls}>Longest side up to 2400 px, JPEG quality 72%</td><td className={tdCls}>Everyday sharing</td></tr>
                                <tr><td className={tdCls}>Low (smallest)</td><td className={tdCls}>Longest side up to 1600 px, JPEG quality 50%</td><td className={tdCls}>The smallest file</td></tr>
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-3 leading-relaxed">
                        In Target size mode the tool divides the budget across your images in proportion to their size, caps each image at
                        220 DPI for its page, and repeats up to four times until the PDF fits. If the budget works out to under about 60 KB
                        per image, it warns you that pictures will look blurry. After converting, it shows the image total, the PDF size and
                        the percentage saved.
                    </p>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Arranging the images</h2>
                    <p className="mt-3 leading-relaxed">
                        The numbers on the thumbnails are the page numbers. Drag a card to move it, or use the up and down arrows. A–Z and Z–A
                        sort by file name and read numbers naturally, so photo2 comes before photo10. Rotate left or right turns one image by
                        90 degrees, and Duplicate adds a copy right after it, which counts toward the 100-image limit.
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
                                <tr><td className={tdCls}>Could not read as an image</td><td className={tdCls}>The file is damaged or in an unsupported format such as HEIC. Convert it to JPG or PNG first.</td></tr>
                                <tr><td className={tdCls}>Maximum is 100 images</td><td className={tdCls}>Make two PDFs, then join them with <Link href="/merge-pdf" className="font-semibold text-purple-800 underline">Merge PDF</Link>.</td></tr>
                                <tr><td className={tdCls}>Enter a size between 0.1 and 500 MB</td><td className={tdCls}>Fix the target field. Convert stays off until the value is valid.</td></tr>
                                <tr><td className={tdCls}>About N KB per image, quite blurry</td><td className={tdCls}>Raise the target size or use fewer images.</td></tr>
                                <tr><td className={tdCls}>Last PDF is above your target</td><td className={tdCls}>Try a higher target, grayscale or fewer images.</td></tr>
                                <tr><td className={tdCls}>Failed to convert images to PDF</td><td className={tdCls}>Try fewer images at a time or the Medium preset, since large photos use a lot of memory.</td></tr>
                                <tr><td className={tdCls}>Pages are huge</td><td className={tdCls}>Fit to image uses the image&rsquo;s pixel size. Choose A4 or US Letter.</td></tr>
                                <tr><td className={tdCls}>Transparent areas turned white</td><td className={tdCls}>Choose Original quality to keep PNG transparency.</td></tr>
                                <tr><td className={tdCls}>Pages are in the wrong order</td><td className={tdCls}>Drag the cards, or sort by name, then convert again.</td></tr>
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
                                    className="block h-full rounded-xl border border-gray-200 p-3 hover:border-purple-600 hover:bg-purple-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-600"
                                >
                                    <span className="block font-semibold text-gray-900">{t.name}</span>
                                    <span className="mt-1 block text-xs text-gray-700">{t.desc}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </article>
            </JpgToPdfClient>
        </>
    );
}