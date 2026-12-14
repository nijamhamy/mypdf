import Link from "next/link";
import { FileCode2 } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import MarkdownToPdfClient from "./MarkdownToPdfClient";

const id = "markdown-to-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function MarkdownToPdfPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">Markdown to PDF</li>
                </ol>
            </nav>

            <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                        <FileCode2 className="size-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        Markdown to Styled PDF Converter Online Free
                    </h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                        Turn README files, ChatGPT/Gemini notes, technical documentation, or study guides into clean,
                        publication-ready PDFs with GitHub-flavored tables, code blocks, checklists, and 5 print themes.
                    </p>
                </header>
                <MarkdownToPdfClient />
            </div>

            <article className="mx-auto mt-8 max-w-6xl space-y-7 rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to convert Markdown to a clean PDF</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>Paste your Markdown text or click <strong>Upload .md</strong> to load a file from your device.</li>
                        <li>Select a print theme: <strong>Clean Modern</strong>, <strong>Academic Serif</strong>, <strong>Developer Tech</strong>, <strong>Executive Report</strong>, or <strong>Minimal</strong>.</li>
                        <li>Choose A4 or US Letter paper size and inspect the live styled preview.</li>
                        <li>Click <strong>Save as PDF</strong> (select <em>Save as PDF</em> in the print dialog for crisp vector text and clickable links), or download standalone HTML or Markdown.</li>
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
                    <Link className="underline" href="/json-formatter">JSON Formatter &amp; Dev Workbench</Link>
                    <Link className="underline" href="/merge-pdf">Merge PDF Files</Link>
                    <Link className="underline" href="/page-numbers">Add Page Numbers</Link>
                </nav>
            </article>
        </main>
    );
}
