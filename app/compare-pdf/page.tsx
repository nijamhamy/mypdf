import Link from "next/link";
import { FileDiff } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import ComparePdfClient from "./ComparePdfClient";

const id = "compare-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function ComparePdfPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">Compare PDF</li>
                </ol>
            </nav>

            <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                        <FileDiff className="size-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        Compare Two PDF Files — Visual &amp; Text Diff Online Free
                    </h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                        Spot every changed number, edited clause, or layout shift between two versions of a contract, invoice,
                        or design proof. Compare side-by-side, inspect pixel diff highlights, or view added and removed text — 100% privately in your browser.
                    </p>
                </header>
                <ComparePdfClient />
            </div>

            <article className="mx-auto mt-8 max-w-6xl space-y-7 rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to compare two PDF documents</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>Upload your <strong>Original PDF (Version A)</strong> and your <strong>Modified PDF (Version B)</strong>.</li>
                        <li>Inspect the <strong>Visual Diff Overlay</strong> — changed areas are highlighted in bright red with an exact percentage of changed pixels.</li>
                        <li>Switch to <strong>Side by Side</strong> to inspect both pages visually, or open <strong>Text Diff</strong> to see added and removed words.</li>
                        <li>Download any diff overlay as a PNG for review notes or audit records.</li>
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
                    <Link className="underline" href="/redact-pdf">Redact Sensitive PDF Info</Link>
                    <Link className="underline" href="/merge-pdf">Merge PDF Files</Link>
                    <Link className="underline" href="/json-formatter">JSON Diff &amp; Formatter</Link>
                </nav>
            </article>
        </main>
    );
}
