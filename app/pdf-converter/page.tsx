import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightLeft, ShieldCheck } from "lucide-react";
import ToolsExplorer from "./ToolsExplorer";
import { TOOLS } from "@/lib/tools";
import { toolById } from "@/lib/tool-directory";

const SITE = siteConfig.url;
const SLUG = "pdf-converter";
const PAGE_URL = `${SITE}/${SLUG}`;
const TITLE = "PDF Converter Hub: All Free PDF Tools Online | MyPDF.site";
const DESCRIPTION =
    "Open popular PDF tools in one place: convert PDF to JPG and JPG to PDF, merge, split, rotate, compress and more. Files are processed in your browser.";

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
        images: [{ url: "/og-image.png", width: 1200, height: 630, alt: TITLE }],
    },
    twitter: {
        card: "summary_large_image",
        title: TITLE,
        description: DESCRIPTION,
        images: ["/og-image.png"],
    },
};

const converterLinks = [
    ["pdf-to-word", "PDF → DOCX"],
    ["pdf-to-jpg", "PDF → Image"],
    ["jpg-to-pdf", "Image → PDF"],
    ["ocr-pdf-image", "Scan → Text"],
] as const;

const HUB_FAQS: { q: string; a: string }[] = [
    {
        q: "Are my PDFs and images uploaded to a server when I use these tools?",
        a: "No. Every converter and editor on MyPDF.site runs locally inside your web browser using client-side JavaScript rendering and PDF libraries. Your documents remain on your computer or phone throughout processing.",
    },
    {
        q: "Which tool should I use to turn photos or scans into a single PDF?",
        a: "Use JPG to PDF when you have several different photos (JPG, PNG, or WebP) that you want to combine into one multi-page PDF. If you need multiple copies of the same photo arranged on one printable page, use the Image Sheet maker instead.",
    },
    {
        q: "How can I make a large PDF smaller without ruining readability?",
        a: "Open the Compress PDF tool and choose a balanced compression preset. If your document is still too large for email or portal uploads, consider splitting out unnecessary pages first with Split PDF.",
    },
    {
        q: "Can I convert scanned PDFs into editable Word documents?",
        a: "Yes. Open PDF to Word and select Scanned PDF (OCR) mode. The built-in OCR engine supports 40 languages—including English, Arabic, Tamil, and Hindi—and runs directly in your browser.",
    },
];

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "CollectionPage",
            "@id": `${PAGE_URL}#page`,
            name: "PDF Converter Hub",
            url: PAGE_URL,
            description: DESCRIPTION,
            inLanguage: "en",
            isAccessibleForFree: true,
            breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
            mainEntity: {
                "@type": "ItemList",
                numberOfItems: TOOLS.length,
                itemListElement: TOOLS.map((tool, index) => ({
                    "@type": "ListItem",
                    position: index + 1,
                    name: tool.title,
                    url: new URL(tool.href, SITE).toString(),
                })),
            },
        },
        {
            "@type": "FAQPage",
            mainEntity: HUB_FAQS.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: { "@type": "Answer", text: item.a },
            })),
        },
        {
            "@type": "BreadcrumbList",
            "@id": `${PAGE_URL}#breadcrumb`,
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
                { "@type": "ListItem", position: 2, name: "PDF Converter Hub", item: PAGE_URL },
            ],
        },
    ],
};

export default function PDFConverterPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-14 pt-6 sm:px-6">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
            <div className="mx-auto max-w-7xl space-y-8">
                <nav aria-label="Breadcrumb" className="text-sm text-slate-600">
                    <ol className="flex items-center gap-2">
                        <li><Link href="/" className="font-semibold text-red-800 hover:underline">Home</Link></li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-slate-900">PDF Converter</li>
                    </ol>
                </nav>
                <section className="grid gap-6 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-8 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-10 lg:p-10">
                    <div>
                        <span className="mb-4 grid size-12 place-items-center rounded-xl bg-blue-100 text-blue-800"><ArrowRightLeft size={24} aria-hidden="true" /></span>
                        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">PDF Converter</h1>
                        <p className="mt-3 max-w-lg text-base leading-relaxed text-slate-600">Convert PDFs to Word or images, and turn photos into PDFs. Browse the full directory for tools to organize, sign or build documents.</p>
                        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-700"><ShieldCheck size={18} className="shrink-0 text-teal-700" aria-hidden="true" /> Files are processed in your browser.</p>
                    </div>
                    <nav aria-label="Quick conversions" className="rounded-2xl border border-blue-100 bg-blue-50 p-4 sm:p-5">
                        <h2 className="mb-3 font-bold text-slate-950">Quick conversions</h2>
                        <ul className="grid grid-cols-2 gap-2 sm:gap-3">
                            {converterLinks.map(([id, format]) => {
                                const tool = toolById(id);
                                if (!tool) return null;
                                return <li key={id}>
                                    <Link href={tool.href} className="flex h-full flex-col gap-2 rounded-xl border border-blue-200 bg-white p-3 hover:border-blue-500 focus-visible:outline-2 focus-visible:outline-blue-700">
                                        <tool.icon aria-hidden="true" size={21} className="text-blue-800" />
                                        <span className="text-sm font-bold text-slate-950">{tool.title}</span>
                                        <span className="text-sm text-slate-600">{format}</span>
                                    </Link>
                                </li>;
                            })}
                        </ul>
                    </nav>
                </section>
                <ToolsExplorer anchor="all-tools" />

                    <article className="space-y-8 rounded-2xl border border-gray-200 bg-white p-6 leading-relaxed text-gray-800 shadow-sm sm:p-10">
                        <section aria-labelledby="hub-guide-heading" className="space-y-3">
                            <h2 id="hub-guide-heading" className="text-2xl font-bold text-gray-900">
                                How Browser-Based PDF Conversion Works
                            </h2>
                            <p>
                                Traditional online PDF converters require uploading your files to a remote cloud server, waiting in a processing queue, and downloading the output afterward. MyPDF.site takes a client-first approach: when you open any tool from this hub, your browser loads lightweight PDF rendering and assembly engines directly onto your device.
                            </p>
                            <p>
                                Because all parsing, image compression, page reordering, and optical character recognition (OCR) happen locally in device memory, sensitive contracts, academic transcripts, invoices, and personal IDs never leave your computer or phone. For best results on large files, close unused browser tabs so sufficient RAM is available, and always keep a backup copy of your original document before making structural edits.
                            </p>
                            <p className="text-sm text-gray-700">
                                Want to explore detailed tutorials? Visit our{" "}
                                <Link href="/blogs" className="font-medium text-red-800 underline">
                                    PDF guides and blog
                                </Link>
                                , read the{" "}
                                <Link href="/features" className="font-medium text-red-800 underline">
                                    platform features overview
                                </Link>
                                , or check the{" "}
                                <Link href="/faq" className="font-medium text-red-800 underline">
                                    general FAQ
                                </Link>
                                .
                            </p>
                        </section>

                        <section aria-labelledby="hub-faq-heading" className="space-y-4">
                            <h2 id="hub-faq-heading" className="text-2xl font-bold text-gray-900">
                                Frequently Asked Questions
                            </h2>
                            <div className="space-y-4">
                                {HUB_FAQS.map((item) => (
                                    <div key={item.q}>
                                        <h3 className="font-semibold text-gray-900">{item.q}</h3>
                                        <p className="mt-1 text-sm leading-relaxed text-gray-700">{item.a}</p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </article>
            </div>
        </main>
    );
}