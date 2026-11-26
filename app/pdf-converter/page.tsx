import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowRightLeft, MousePointerClick, ShieldCheck, Zap } from "lucide-react";
import ToolsExplorer from "./ToolsExplorer";
import { TOOLS } from "@/lib/tools";
import ToolViewCount from "@/components/ToolViewCount";

const SITE = "https://mypdf.site";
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
        siteName: "MyPDF.site",
        type: "website",
        locale: "en_US",
    },
    twitter: {
        card: "summary",
        title: TITLE,
        description: DESCRIPTION,
    },
};

const POPULAR_TOOL_IDS = [
    "pdf-to-jpg",
    "jpg-to-pdf",
    "merge-pdf",
    "split-pdf",
    "compress-pdf",
    "pdf-to-word",
];
const POPULAR_LIMIT = 6;

const popularTools = (() => {
    const byId = new Map(TOOLS.map((tool) => [tool.id, tool]));
    const picked = POPULAR_TOOL_IDS.map((id) => byId.get(id)).filter(
        (tool): tool is (typeof TOOLS)[number] => Boolean(tool)
    );
    if (picked.length >= POPULAR_LIMIT) return picked.slice(0, POPULAR_LIMIT);
    const used = new Set(picked.map((tool) => tool.id));
    const fillers = TOOLS.filter((tool) => !used.has(tool.id)).slice(0, POPULAR_LIMIT - picked.length);
    return [...picked, ...fillers];
})();

const converters = TOOLS.filter((tool) => tool.category === "convert");

const BENEFITS = [
    {
        icon: ShieldCheck,
        title: "Files stay on your device",
        text: "Processing happens in your browser, so your documents are not uploaded to our server for conversion.",
    },
    {
        icon: Zap,
        title: "No upload queue",
        text: "Work starts when you click. Speed depends on your device, file size and the options you choose.",
    },
    {
        icon: MousePointerClick,
        title: "No sign-up, no install",
        text: "Open a tool in a modern browser on your computer, tablet or phone.",
    },
];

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
        a: "Yes. Open PDF to Word and select Scanned PDF (OCR) mode. The built-in OCR engine supports 39 languages—including English, Arabic, Tamil, and Hindi—and runs directly in your browser.",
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
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
            />
            <div className="bg-gray-50 px-4 pt-6 sm:px-6 lg:px-8">
                <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl text-sm text-gray-800">
                    <ol className="flex flex-wrap items-center gap-2">
                        <li>
                            <Link href="/" className="font-medium text-blue-700 underline-offset-2 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">PDF Converter Hub</li>
                    </ol>
                </nav>
            </div>
            <main className="min-h-screen bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl space-y-16">
                    <header className="text-center">
                        <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
                            PDF Converter Hub
                        </h1>
                        <p className="mx-auto max-w-2xl text-lg text-gray-700 sm:text-xl">
                            Start with the most-used PDF tools, convert PDFs to images and images to PDFs, or browse every tool below.
                            Processing runs in your browser.
                        </p>
                    </header>

                    <section aria-labelledby="popular-heading" className="space-y-6">
                        <div className="flex flex-wrap items-end justify-between gap-2">
                            <div>
                                <h2 id="popular-heading" className="text-2xl font-bold text-gray-900 sm:text-3xl">
                                    Popular PDF tools
                                </h2>
                                <p className="mt-1 text-sm text-gray-700">Quick access to common tasks. Open a tool to see its options and limits.</p>
                            </div>
                            <a href="#all-tools" className="text-sm font-semibold text-blue-700 underline-offset-2 hover:underline">
                                Browse all tools
                            </a>
                        </div>

                        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {popularTools.map((tool, index) => (
                                <li key={tool.id}>
                                    <Link
                                        href={tool.href}
                                        className={`group flex h-full flex-col justify-between rounded-2xl border p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${tool.cardBg}`}
                                    >
                                        <div>
                                            <div className="mb-4 flex items-center justify-between">
                                                <tool.icon className={`h-8 w-8 ${tool.iconColor}`} aria-hidden="true" />
                                                {index < 3 && (
                                                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-gray-800 shadow-sm">
                                                        Popular
                                                    </span>
                                                )}
                                            </div>
                                            <h3 className="mb-2 text-xl font-bold text-gray-900">{tool.title}</h3>
                                            <p className="text-sm leading-relaxed text-gray-700">{tool.short}</p>
                                        </div>
                                        <div className="mt-6 flex items-center justify-between gap-3">
                                            <div className="flex items-center text-sm font-semibold text-blue-700">
                                                <span>Open tool</span>
                                                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                            </div>
                                            <ToolViewCount slug={tool.id} />
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section aria-labelledby="converters-heading" className="space-y-6">
                        <h2 id="converters-heading" className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            Converters
                        </h2>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            {converters.map((tool) => {
                                const isPdfSource = tool.id === "pdf-to-jpg";
                                return (
                                    <Link
                                        key={tool.id}
                                        href={tool.href}
                                        className={`group flex flex-col justify-between rounded-3xl border p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${tool.cardBg}`}
                                    >
                                        <div>
                                            <div className="mb-6 flex items-center gap-3">
                                                <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-gray-800 shadow-sm">
                                                    {isPdfSource ? "PDF" : "JPG · PNG · WebP"}
                                                </span>
                                                <ArrowRightLeft className="h-5 w-5 text-gray-600" aria-hidden="true" />
                                                <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-gray-800 shadow-sm">
                                                    {isPdfSource ? "JPG · PNG · WebP" : "PDF"}
                                                </span>
                                            </div>
                                            <div className="mb-3 flex items-center gap-3">
                                                <tool.icon className={`h-8 w-8 ${tool.iconColor}`} aria-hidden="true" />
                                                <h3 className="text-2xl font-bold text-gray-900">{tool.title}</h3>
                                            </div>
                                            <p className="mb-4 text-sm leading-relaxed text-gray-700">{tool.short}</p>
                                            <ul className="list-disc space-y-1.5 pl-5 text-sm text-gray-700">
                                                {tool.points.map((point) => (
                                                    <li key={point}>{point}</li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div className="mt-8 flex items-center justify-between gap-3">
                                            <div className="flex items-center text-sm font-semibold text-blue-700">
                                                <span>Get started</span>
                                                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                            </div>
                                            <ToolViewCount slug={tool.id} />
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>

                    <div id="all-tools" className="scroll-mt-8">
                        <ToolsExplorer />
                    </div>

                    <section aria-labelledby="why-heading" className="space-y-6">
                        <h2 id="why-heading" className="text-2xl font-bold text-gray-900 sm:text-3xl">
                            Why use these tools
                        </h2>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                            {BENEFITS.map((benefit) => (
                                <div key={benefit.title} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                                    <benefit.icon className="mb-3 h-7 w-7 text-blue-700" aria-hidden="true" />
                                    <h3 className="mb-2 font-bold text-gray-900">{benefit.title}</h3>
                                    <p className="text-sm leading-relaxed text-gray-700">{benefit.text}</p>
                                </div>
                            ))}
                        </div>
                    </section>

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
                                <Link href="/blogs" className="font-medium text-blue-700 underline">
                                    PDF guides and blog
                                </Link>
                                , read the{" "}
                                <Link href="/features" className="font-medium text-blue-700 underline">
                                    platform features overview
                                </Link>
                                , or check the{" "}
                                <Link href="/faq" className="font-medium text-blue-700 underline">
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
        </>
    );
}