import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import ImageSheetClient from "./ImageSheetClient";

const SITE = siteConfig.url;
const SLUG = "image-sheet";
const URL = `${SITE}/${SLUG}`;
const TITLE = "Image Sheet Maker: Print Copies on PDF | MyPDF.site"; // 51 chars
const DESCRIPTION =
    "Place one image or single-page PDF several times on a printable sheet. Make passport photo sheets, labels or cards, with cut lines. Runs in your browser."; // 153 chars

export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: URL },
    openGraph: {
        title: TITLE,
        description: DESCRIPTION,
        url: URL,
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
        q: "Is my image uploaded to a server?",
        a: "No. The image or PDF page is read, laid out and exported in your browser, and the file is not sent to our server for this tool. Very large images or high DPI settings can exceed browser memory, so lower the DPI if the page slows down or fails.",
    },
    {
        q: "How many passport photos fit on an A4 page?",
        a: "With the default 10 mm margin, 5 mm gap, rotation allowed and automatic orientation, 35 × 45 mm photos fit 21 per A4 sheet. Smaller margins or gaps may fit more. Check your country's official photo requirements yourself, because this tool does not verify head size, background or other rules.",
    },
    {
        q: "Why is my PDF rejected?",
        a: "Only single-page PDFs are accepted, because the page is drawn as a picture and repeated. If your file has several pages, use Split PDF to extract the page you need, then upload that file. Password-protected PDFs must be unlocked in the program that created them.",
    },
    {
        q: "Which output format should I choose?",
        a: "Choose PDF for printing: it keeps the exact page size and includes every sheet. PNG and JPG save the first sheet only, which suits sending one sheet to a print shop or sharing a preview.",
    },
    {
        q: "What does the print resolution warning mean?",
        a: "The tool divides the source image's pixel size by the printed size of each box to estimate DPI. Below 150 DPI it warns that the image may look blurry. Use a larger original or smaller copies to raise the value.",
    },
    {
        q: "Why do my printed copies come out the wrong size?",
        a: "Most print dialogs default to Fit to page, which shrinks the sheet slightly. Choose Actual size or 100% scale, and measure a test print with a ruler before printing many copies.",
    },
];

const related = [
    { href: "/jpg-to-pdf", name: "JPG to PDF", desc: "Combine different images into one PDF." },
    { href: "/split-pdf", name: "Split PDF", desc: "Extract the single page you want to repeat." },
    { href: "/merge-pdf", name: "Merge PDF", desc: "Join several PDF files into one document." },
    { href: "/compress-pdf", name: "Compress PDF", desc: "Shrink a large sheet before emailing it." },
    { href: "/pdf-to-jpg", name: "PDF to JPG", desc: "Turn PDF pages into images." },
    { href: "/rotate-pdf", name: "Rotate PDF", desc: "Fix sideways pages before printing." },
    { href: "/edit-pdf", name: "Edit PDF", desc: "Add text, shapes or notes to a PDF." },
    { href: "/pdf-converter", name: "PDF Converter", desc: "Convert between PDF and other formats." },
];

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebApplication",
            "@id": `${URL}#webapp`,
            name: "Image Sheet Maker",
            url: URL,
            description: DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any (web browser)",
            browserRequirements: "Requires JavaScript",
            inLanguage: "en",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Copies per sheet, custom grid or fixed photo size layouts",
                "A3, A4, A5, A6, Letter, Legal, photo paper and custom page sizes",
                "Optional solid or dashed cut lines",
                "Live preview with estimated print resolution",
                "Save as PDF, PNG or JPG in your browser",
            ],
            breadcrumb: { "@id": `${URL}#breadcrumb` },
        },
        {
            "@type": "FAQPage",
            "@id": `${URL}#faq`,
            mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
        },
        {
            "@type": "BreadcrumbList",
            "@id": `${URL}#breadcrumb`,
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
                { "@type": "ListItem", position: 2, name: "Image Sheet", item: URL },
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

            <div className="bg-gray-50 px-3 pt-6 sm:px-6">
                <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
                    <ol className="flex items-center gap-2">
                        <li>
                            <Link href="/" className="font-medium text-cyan-800 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Image Sheet</li>
                    </ol>
                </nav>
            </div>

            <ImageSheetClient>
                <article className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 text-gray-800 shadow-sm sm:p-8">
                    <h2 className="text-2xl font-bold text-gray-900">How to put several copies of an image on one printable sheet</h2>
                    <p className="mt-3 leading-relaxed">
                        This tool repeats a single image, or one page of a PDF, across a sheet of paper so you can print many copies at once.
                        It suits passport-style photo sheets, labels, stickers, business cards and repeated artwork. Everything runs in your
                        browser, and you see a live preview before you save anything.
                    </p>
                    <ol className="mt-4 list-decimal space-y-1 pl-6 leading-relaxed">
                        <li>Choose a JPG, PNG or WebP image, or a PDF with exactly one page.</li>
                        <li>Pick a layout mode: copies per sheet, custom grid or fixed photo size.</li>
                        <li>Set the paper size, orientation, margin, gap, image fit, rotation and cut lines.</li>
                        <li>Check the preview and the estimated print resolution.</li>
                        <li>Save as PDF, PNG or JPG, then print at Actual size or 100%.</li>
                    </ol>

                    <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-gray-900">Print a sheet of 2 ? 2 inch photos</h2>
                        <p className="mt-3 leading-relaxed">Choose a fixed photo size of 2 ? 2 inches and select the paper loaded in your printer. Use the preview to see how many copies fit inside the margins.</p>
                        <p className="mt-3 leading-relaxed">Print using Actual size or 100% and measure one photo with a ruler before cutting the sheet. If the photos are for an application, confirm the required dimensions with the issuing authority.</p>
                    </section>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Choosing a layout mode</h2>
                    <p className="mt-3 leading-relaxed">
                        <strong>Copies per sheet</strong> takes a number from 1 to 200. The tool tests every row and column combination for that
                        number, in portrait and landscape when orientation is Automatic, and keeps the arrangement that gives the largest
                        pictures. <strong>Custom grid</strong> lets you set exact rows and columns (up to 20 each) when you want a specific
                        pattern, such as 3 × 4.
                    </p>
                    <p className="mt-3 leading-relaxed">
                        <strong>Fixed photo size</strong> is for prints that must have an exact width and height. Pick a preset or type your own
                        size, and the tool counts how many boxes fit inside the margins. If rotation is allowed, it also tries each photo turned
                        90° and uses whichever arrangement fits more. Leave the number of copies at 0 to fill the page, or enter a total (up to
                        2000) and extra sheets are added, up to 100 sheets.
                    </p>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Photo size reference</h2>
                    <p className="mt-3 leading-relaxed">
                        Counts below use the default 10 mm margin, 5 mm gap, rotation allowed and Automatic orientation.
                    </p>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[480px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Preset</th>
                                    <th className={thCls}>Size</th>
                                    <th className={thCls}>Paper</th>
                                    <th className={thCls}>Copies per sheet</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>Passport / ID</td><td className={tdCls}>35 × 45 mm</td><td className={tdCls}>A4</td><td className={tdCls}>21</td></tr>
                                <tr><td className={tdCls}>US passport</td><td className={tdCls}>2 × 2 in (50.8 mm)</td><td className={tdCls}>US Letter</td><td className={tdCls}>12</td></tr>
                                <tr><td className={tdCls}>Stamp</td><td className={tdCls}>20 × 25 mm</td><td className={tdCls}>A4</td><td className={tdCls}>66</td></tr>
                                <tr><td className={tdCls}>ID card</td><td className={tdCls}>85.6 × 54 mm</td><td className={tdCls}>A4</td><td className={tdCls}>9</td></tr>
                                <tr><td className={tdCls}>Business card</td><td className={tdCls}>90 × 55 mm</td><td className={tdCls}>A4</td><td className={tdCls}>8</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Settings reference</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[480px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Setting</th>
                                    <th className={thCls}>Options</th>
                                    <th className={thCls}>Notes</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>Paper size</td><td className={tdCls}>A3, A4, A5, A6, Letter, Legal, 4 × 6 in, 5 × 7 in, custom</td><td className={tdCls}>Units can be millimetres, centimetres or inches.</td></tr>
                                <tr><td className={tdCls}>Fit in each box</td><td className={tdCls}>Whole image, fill the box, stretch</td><td className={tdCls}>Fill crops the edges. Stretch can distort the picture.</td></tr>
                                <tr><td className={tdCls}>Cut lines</td><td className={tdCls}>Off, solid or dashed, any color</td><td className={tdCls}>Drawn around every copy.</td></tr>
                                <tr><td className={tdCls}>Format</td><td className={tdCls}>PDF, PNG, JPG</td><td className={tdCls}>PDF includes all sheets. PNG and JPG save the first sheet only.</td></tr>
                                <tr><td className={tdCls}>Resolution</td><td className={tdCls}>150, 200, 300, 600 DPI</td><td className={tdCls}>300 DPI is the usual choice for print.</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Printing tips</h2>
                    <p className="mt-3 leading-relaxed">
                        Open the saved file in a PDF viewer and choose Actual size or 100% in the print dialog. Fit to page rescales the sheet
                        and the copies will no longer match the size you chose. Print one test page first and measure it, since colors and
                        small size differences can vary between screen and printer.
                    </p>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Troubleshooting</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[480px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Message or problem</th>
                                    <th className={thCls}>What to do</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>This PDF has several pages</td><td className={tdCls}>Extract one page with <Link href="/split-pdf" className="font-semibold text-cyan-800 underline">Split PDF</Link>, then upload it.</td></tr>
                                <tr><td className={tdCls}>PDF is password protected</td><td className={tdCls}>Remove the password in the program that created it.</td></tr>
                                <tr><td className={tdCls}>Image could not be opened</td><td className={tdCls}>HEIC is not supported by most browsers. Convert to JPG or PNG first.</td></tr>
                                <tr><td className={tdCls}>Margins and gaps leave no room</td><td className={tdCls}>Reduce the margin or gap, or choose a larger page.</td></tr>
                                <tr><td className={tdCls}>The photo is larger than the printable area</td><td className={tdCls}>Use a bigger page, a smaller photo size or smaller margins.</td></tr>
                                <tr><td className={tdCls}>Image would be too large at this DPI</td><td className={tdCls}>Lower the DPI. A3 at 600 DPI as PNG or JPG exceeds the browser limit.</td></tr>
                                <tr><td className={tdCls}>Blurry print</td><td className={tdCls}>Use a larger original, or make the copies smaller.</td></tr>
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
                                    className="block h-full rounded-xl border border-gray-200 p-3 hover:border-cyan-600 hover:bg-cyan-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
                                >
                                    <span className="block font-semibold text-gray-900">{t.name}</span>
                                    <span className="mt-1 block text-xs text-gray-700">{t.desc}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </article>
            </ImageSheetClient>
        </>
    );
}