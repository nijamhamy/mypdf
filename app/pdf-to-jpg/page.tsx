import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import PdfToJpgClient from "./PdfToJpgClient";

const SITE = siteConfig.url;
const SLUG = "pdf-to-jpg";
const PAGE_URL = `${SITE}/${SLUG}`;
const TITLE = "PDF to JPG, PNG or WebP Converter Online | MyPDF.site"; // 53 chars
const DESCRIPTION =
    "Convert PDF pages to JPG, PNG or WebP in your browser. Pick pages and DPI, preview the pixel size, and download one image or a ZIP. Nothing is uploaded."; // 152 chars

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
        a: "No. The PDF is opened and each page is drawn in your browser, and the file is not sent to our server for this conversion. Very large pages or high DPI settings can use a lot of browser memory, so lower the DPI or convert fewer pages if the conversion fails.",
    },
    {
        q: "Which format should I choose: JPG, PNG or WebP?",
        a: "JPG gives smaller files and suits photos and scans. PNG is lossless, so text and line art stay sharp, but the files are larger. WebP is small, but not every app can open it, and a browser that cannot export WebP will show an error, in which case choose JPG or PNG.",
    },
    {
        q: "What DPI should I use?",
        a: "The default 150 DPI is fine for screens and email. Use 300 DPI for printing or small text, and 72 DPI for quick previews. A higher DPI gives more pixels and larger files. Each page is limited to 25 million pixels, so very large pages come out smaller than the DPI you chose, and the tool tells you when that happens.",
    },
    {
        q: "Do I get one image or a ZIP file?",
        a: "One selected page downloads as a single image. Two or more pages download as one ZIP named with your prefix and “-images”. Inside, each file is named with the prefix and the page number, such as pages-page-03.jpg, padded so they sort correctly.",
    },
    {
        q: "Can I convert a password-protected PDF?",
        a: "No. This tool cannot decrypt protected PDFs and will say the file could not be opened. Remove the password in the program that created the PDF, save a copy, and upload that copy.",
    },
    {
        q: "Will the images have a transparent background?",
        a: "No. Every page is drawn on a white background before it is saved, so transparent areas of the PDF become white, even in PNG files. If you need transparency, use the original artwork instead.",
    },
];

const related = [
    { href: "/jpg-to-pdf", name: "JPG to PDF", desc: "Turn images back into a PDF." },
    { href: "/pdf-converter", name: "PDF Converter", desc: "Convert between PDF and other formats." },
    { href: "/pdf-to-word", name: "PDF to Word", desc: "Get an editable document from a PDF." },
    { href: "/split-pdf", name: "Split PDF", desc: "Extract the pages you need first." },
    { href: "/merge-pdf", name: "Merge PDF", desc: "Combine several PDFs into one file." },
    { href: "/compress-pdf", name: "Compress PDF", desc: "Make a large PDF smaller." },
    { href: "/rotate-pdf", name: "Rotate PDF", desc: "Fix sideways pages before converting." },
    { href: "/image-sheet", name: "Image Sheet", desc: "Print several copies of an image on one page." },
];

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebApplication",
            "@id": `${PAGE_URL}#webapp`,
            name: "PDF to JPG Converter",
            url: PAGE_URL,
            description: DESCRIPTION,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any (web browser)",
            browserRequirements: "Requires JavaScript",
            inLanguage: "en",
            isAccessibleForFree: true,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            featureList: [
                "Convert selected PDF pages to JPG, PNG or WebP",
                "Choose 72, 100, 150, 200 or 300 DPI with a pixel size estimate",
                "Pick pages with thumbnails or a range such as 1-3, 5",
                "Download one image or a ZIP of several pages",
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
                { "@type": "ListItem", position: 2, name: "PDF to JPG", item: PAGE_URL },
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
                            <Link href="/" className="font-medium text-amber-800 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">PDF to JPG</li>
                    </ol>
                </nav>
            </div>

            <PdfToJpgClient>
                <article className="mx-auto mt-6 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                    <h2 className="text-2xl font-bold text-gray-900">How to convert PDF pages to images</h2>
                    <p className="mt-3 leading-relaxed">
                        This tool turns the pages of a PDF into JPG, PNG or WebP pictures. It is useful when you need a page for a slide,
                        a website, a chat message, a form that only accepts images, or a quick preview. You pick the pages, the format and the
                        resolution, and the conversion happens in your browser.
                    </p>
                    <ol className="mt-4 list-decimal space-y-1 pl-6 leading-relaxed">
                        <li>Choose one PDF. The page count and file size appear once it opens.</li>
                        <li>Choose JPG, PNG or WebP, then the resolution in DPI.</li>
                        <li>Select pages by clicking thumbnails or by typing a range such as 1-3, 5.</li>
                        <li>Select Convert. One page downloads as an image, and several pages download as a ZIP.</li>
                        <li>Open the result and check that text is readable before you share it.</li>
                    </ol>

                    <section className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-gray-900">Export one chart page for a presentation</h2>
                        <p className="mt-3 leading-relaxed">If a chart is on page 8, select that page and try PNG to keep its labels and fine lines sharp. Use a higher resolution if the chart needs to fill the slide.</p>
                        <p className="mt-3 leading-relaxed">Check the chart labels at presentation size. If you need a smaller attachment, try JPG and compare how the legend looks after export.</p>
                    </section>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Choosing the image format</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[520px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Format</th>
                                    <th className={thCls}>Best for</th>
                                    <th className={thCls}>Quality slider</th>
                                    <th className={thCls}>Notes</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>JPG</td><td className={tdCls}>Photos, scans, everyday sharing</td><td className={tdCls}>30% to 100%, starts at 90%</td><td className={tdCls}>Smaller files, lossy compression.</td></tr>
                                <tr><td className={tdCls}>PNG</td><td className={tdCls}>Text, line art, screenshots</td><td className={tdCls}>Not used, always lossless</td><td className={tdCls}>Sharpest result, largest files.</td></tr>
                                <tr><td className={tdCls}>WebP</td><td className={tdCls}>Small images for websites</td><td className={tdCls}>30% to 100%, starts at 90%</td><td className={tdCls}>Some apps cannot open it, and some browsers cannot create it.</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Resolution and pixel size</h2>
                    <p className="mt-3 leading-relaxed">
                        A PDF page has a physical size, so DPI decides how many pixels it becomes. The tool shows the estimated pixel size of
                        the first page before you convert. The table shows an A4 page as an example, and the real numbers for your file may
                        differ by a pixel or two.
                    </p>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[480px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>DPI</th>
                                    <th className={thCls}>A4 page in pixels</th>
                                    <th className={thCls}>Typical use</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className={tdCls}>72</td><td className={tdCls}>595 × 842</td><td className={tdCls}>Quick previews and thumbnails</td></tr>
                                <tr><td className={tdCls}>100</td><td className={tdCls}>827 × 1169</td><td className={tdCls}>Small web images</td></tr>
                                <tr><td className={tdCls}>150</td><td className={tdCls}>1240 × 1754</td><td className={tdCls}>Default for screens and email</td></tr>
                                <tr><td className={tdCls}>200</td><td className={tdCls}>1654 × 2339</td><td className={tdCls}>Sharper reading on large screens</td></tr>
                                <tr><td className={tdCls}>300</td><td className={tdCls}>2480 × 3508</td><td className={tdCls}>Printing and fine text</td></tr>
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-3 leading-relaxed">
                        Each page is limited to 25 million pixels to protect browser memory. An A2 page at 300 DPI is over that limit, so the
                        tool lowers the resolution for it and says so. Other pages in the same PDF can have different sizes from the first page.
                    </p>

                    <h2 className="mt-8 text-2xl font-bold text-gray-900">Selecting pages and naming files</h2>
                    <p className="mt-3 leading-relaxed">
                        The highlighted thumbnails are the pages that will be converted. Typing a valid range updates the thumbnails, and
                        clicking a thumbnail rewrites the range. Use Select all to start again, or Select none and then pick only what you need.
                        The file name prefix defaults to your PDF&rsquo;s name. Page numbers are padded to the width of the PDF&rsquo;s total
                        page count, so a 12-page file produces names ending in 01 to 12.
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
                                <tr><td className={tdCls}>Choose a PDF file (.pdf)</td><td className={tdCls}>Only PDFs are accepted. To work with images, use <Link href="/jpg-to-pdf" className="font-semibold text-amber-800 underline">JPG to PDF</Link>.</td></tr>
                                <tr><td className={tdCls}>This PDF could not be opened</td><td className={tdCls}>The file may be damaged or password-protected. Remove the password, save a fresh copy and try again.</td></tr>
                                <tr><td className={tdCls}>Enter valid pages from 1 to N</td><td className={tdCls}>Use numbers within the page count, such as 1-3, 5. The Convert button stays off until the range is valid.</td></tr>
                                <tr><td className={tdCls}>Convert button is greyed out</td><td className={tdCls}>No pages are selected, or the range has an error.</td></tr>
                                <tr><td className={tdCls}>Page previews could not be generated</td><td className={tdCls}>You can still convert. Select pages with the range field instead.</td></tr>
                                <tr><td className={tdCls}>Could not create WebP images</td><td className={tdCls}>Your browser cannot export WebP. Choose JPG or PNG.</td></tr>
                                <tr><td className={tdCls}>Conversion failed</td><td className={tdCls}>Try a lower DPI or fewer pages at a time. All images are held in memory until the ZIP is built.</td></tr>
                                <tr><td className={tdCls}>Text looks soft</td><td className={tdCls}>Raise the DPI, or choose PNG instead of a low-quality JPG.</td></tr>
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
                                    className="block h-full rounded-xl border border-gray-200 p-3 hover:border-amber-600 hover:bg-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
                                >
                                    <span className="block font-semibold text-gray-900">{t.name}</span>
                                    <span className="mt-1 block text-xs text-gray-700">{t.desc}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </article>
            </PdfToJpgClient>
        </>
    );
}