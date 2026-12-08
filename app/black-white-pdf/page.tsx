import Link from "next/link";
import { Contrast } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import BlackWhiteClient from "./BlackWhiteClient";

const id = "black-white-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function BlackWhitePdfPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li>
                        <Link href="/" className="font-medium text-red-800 hover:underline">
                            Home
                        </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">
                        Black &amp; White PDF &amp; Image Converter
                    </li>
                </ol>
            </nav>

            <div className="mx-auto mt-8 max-w-5xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                        <Contrast className="size-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        Black &amp; White PDF &amp; Image Converter
                    </h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                        Turn color PDF books (100–150+ pages) and images into crisp, print-ready black and white or enhanced grayscale.
                        Remove colored backgrounds, keep small text razor-sharp, and preview before converting — all privately in your browser.
                    </p>
                </header>
                <BlackWhiteClient />
            </div>

            <article className="mx-auto mt-6 max-w-5xl space-y-7 rounded-2xl border border-gray-100 bg-white p-5 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to convert a color PDF book to clean black &amp; white</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>Select one or more color PDF books or images (JPG, PNG, WebP). Everything stays on your device.</li>
                        <li>Pick a preset: <strong>Book &amp; Textbook</strong> for razor-sharp 1-bit print text with halftoned illustrations, <strong>Illustrated / Grayscale</strong> for smooth shading, or <strong>Fast Vector Gray</strong> to keep selectable text.</li>
                        <li>Use the <strong>Before / After</strong> live preview to step through pages and adjust Ink Darkness or DPI before converting the whole book.</li>
                        <li>Click <strong>Convert to Black &amp; White</strong> and download your print-ready PDF, individual images, or a ZIP archive.</li>
                    </ol>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Choosing the best mode for large books</h2>
                    <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
                        <li><strong>Clean Black &amp; White (1-bit):</strong> Best for laser printing, textbooks, notes, and scanned color books. Uses adaptive thresholding to remove tinted boxes and shadows while keeping even 7pt footnotes sharp.</li>
                        <li><strong>Enhanced Grayscale:</strong> Best for photography books, medical diagrams, and slides where subtle gray gradients matter.</li>
                        <li><strong>Vector Grayscale:</strong> Best when you need instant conversion of a 150+ page digital PDF and want to keep text selectable and searchable.</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Frequently asked questions</h2>
                    <div className="mt-4 space-y-3">
                        {faqs.map(({ q, a }) => (
                            <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                                <summary className="cursor-pointer font-semibold">{q}</summary>
                                <p className="mt-2 leading-relaxed">{a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <nav aria-label="Related tools" className="flex flex-wrap gap-4 border-t border-gray-200 pt-4 font-semibold text-red-800">
                    <Link className="underline" href="/compress-pdf">Compress PDF after converting</Link>
                    <Link className="underline" href="/split-pdf">Split chapters from a PDF book</Link>
                    <Link className="underline" href="/paperluma-scan">Clean up document photos</Link>
                </nav>
            </article>
        </main>
    );
}
