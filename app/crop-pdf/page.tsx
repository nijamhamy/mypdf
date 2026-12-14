import Link from "next/link";
import { Crop } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import CropPdfClient from "./CropPdfClient";

const id = "crop-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function CropPdfPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">Crop PDF Margins</li>
                </ol>
            </nav>

            <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                        <Crop className="size-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        Crop PDF Margins &amp; Auto-Trim Whitespace Online Free
                    </h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                        Trim extra white margins from scanned books, research papers, or slides for Kindle, iPad, and clean printing.
                        Auto-detect whitespace in one click or fine-tune Top, Bottom, Left, and Right margins with lossless vector output.
                    </p>
                </header>
                <CropPdfClient />
            </div>

            <article className="mx-auto mt-8 max-w-6xl space-y-7 rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to trim PDF margins cleanly</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>Open your PDF and click <strong>Auto-Trim Whitespace</strong> to detect empty page borders automatically.</li>
                        <li>Adjust Top, Bottom, Left, or Right sliders while watching the live red trim preview.</li>
                        <li>Choose whether to apply the crop to <strong>All pages</strong>, the <strong>Current page</strong>, or <strong>Odd / Even pages</strong> (ideal for scanned books with asymmetric binding margins).</li>
                        <li>Download your cropped PDF — fonts and vector graphics stay 100% selectable and sharp.</li>
                    </ol>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Frequently asked questions</h2>
                    <div className="mt-4 space-y-3">
                        {faqs.map(({ q, a }) => (
                            <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                                <summary className="cursor-pointer font-semibold text-gray-900">{q}</summary>
                                <p className="mt-2 leading-relaxed">{a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <nav aria-label="Related tools" className="flex flex-wrap gap-4 border-t border-gray-200 pt-4 font-semibold text-red-800">
                    <Link className="underline" href="/dark-mode-pdf">Dark Mode PDF for Night Reading</Link>
                    <Link className="underline" href="/booklet-nup-pdf">Booklet &amp; N-Up PDF Printer</Link>
                    <Link className="underline" href="/black-white-pdf">Black &amp; White PDF Book Converter</Link>
                </nav>
            </article>
        </main>
    );
}
