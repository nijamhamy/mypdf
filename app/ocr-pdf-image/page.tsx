import Link from "next/link";
import { ScanText } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import OcrClient from "./OcrClient";

const id = "ocr-pdf-image";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function OcrPage() {
    return <main className="min-h-screen bg-gray-50 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
        <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl text-sm text-gray-700">
            <ol className="flex items-center gap-2">
                <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                <li aria-hidden="true">/</li><li aria-current="page" className="font-semibold text-gray-900">PDF &amp; Image OCR</li>
            </ol>
        </nav>
        <div className="mx-auto mt-10 max-w-5xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
            <header className="mb-8 text-center">
                <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-700"><ScanText className="size-8" aria-hidden="true" /></div>
                <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">PDF &amp; Image OCR</h1>
                <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">Turn scanned PDF pages and photos into text you can copy, edit and search. Download a TXT file or a searchable PDF. Your documents are processed in your browser.</p>
            </header>
            <OcrClient />
        </div>
        <article className="mx-auto mt-6 max-w-5xl space-y-7 rounded-2xl border border-gray-100 bg-white p-5 text-gray-800 shadow-sm sm:p-10">
            <section>
                <h2 className="text-2xl font-bold text-gray-900">How to turn an image or scanned PDF into text</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                    <li>Add a PDF or a clear image. Use Advanced OCR settings if pages need rotation, stronger contrast or a specific page range.</li>
                    <li>Choose the language used in the document. For bilingual pages, select the main language and enable English as well.</li>
                    <li>Run OCR and review the result page by page. Check names, dates and numbers against the source.</li>
                    <li>Download TXT to work with the text, or download a searchable PDF to keep the visible pages with a searchable text layer.</li>
                </ol>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">Example for a bilingual scanned document</h2>
                <p className="mt-3 leading-relaxed">For a Tamil application with English reference numbers, choose Tamil and enable English. If only pages 2 and 3 need OCR, enter 2–3 using a hyphen in the page range. Compare the dates and reference numbers against the scan before submitting the result. Use scattered text for stamps and short labels spread across a page.</p>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">PDF and image OCR questions</h2>
                <div className="mt-4 space-y-3">{faqs.map(({ q, a }) => <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 leading-relaxed">{a}</p>
                </details>)}</div>
            </section>
            <nav aria-label="Related tools" className="flex flex-wrap gap-4 border-t border-gray-200 pt-4 font-semibold text-red-800">
                <Link className="underline" href="/paperluma-scan">Clean up document photos</Link>
                <Link className="underline" href="/pdf-to-word">Convert a scanned PDF to Word</Link>
            </nav>
        </article>
    </main>;
}
