import Link from "next/link";
import { Layers3 } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import FlattenPdfClient from "./FlattenPdfClient";

const id = "flatten-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function FlattenPdfPage() {
    return <main className="min-h-screen bg-gray-50 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
        <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl text-sm text-gray-700">
            <ol className="flex items-center gap-2">
                <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                <li aria-hidden="true">/</li><li aria-current="page" className="font-semibold text-gray-900">Flatten PDF</li>
            </ol>
        </nav>
        <div className="mx-auto mt-10 max-w-5xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
            <header className="mb-8 text-center">
                <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-700"><Layers3 className="size-8" aria-hidden="true" /></div>
                <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Flatten PDF</h1>
                <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">Make filled form fields part of the page, or save each visible page as a single image inside a new PDF. Your files stay on your device.</p>
            </header>
            <FlattenPdfClient />
        </div>
        <article className="mx-auto mt-6 max-w-5xl space-y-7 rounded-2xl border border-gray-100 bg-white p-5 text-gray-800 shadow-sm sm:p-10">
            <section>
                <h2 className="text-2xl font-bold text-gray-900">How to flatten a filled PDF form</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                    <li>Fill in your form in a PDF viewer and save it. Add that saved file to the tool.</li>
                    <li>Choose <strong>Form fields only</strong> to retain selectable text. Use <strong>Full-page flattening</strong> when you need a visual copy of the pages and visible annotations.</li>
                    <li>Open the flattened preview. Confirm names, dates, and checkboxes match the original before downloading and submitting it.</li>
                </ol>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">Example for a completed application</h2>
                <p className="mt-3 leading-relaxed">For a form that asks you to upload a flattened copy, start with Form fields only. Test a name field and a selected checkbox in the output preview. If the recipient asks for an image-only PDF, use Full-page flattening and choose lossless PNG to keep small labels sharp.</p>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">Flatten PDF questions</h2>
                <div className="mt-4 space-y-3">{faqs.map(({ q, a }) => <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 leading-relaxed">{a}</p>
                </details>)}</div>
            </section>
            <nav aria-label="Related tools" className="flex flex-wrap gap-4 border-t border-gray-200 pt-4 font-semibold text-red-800">
                <Link className="underline" href="/edit-pdf">Edit a PDF before flattening</Link>
                <Link className="underline" href="/compress-pdf">Compress a flattened PDF</Link>
            </nav>
        </article>
    </main>;
}
