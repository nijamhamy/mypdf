import Link from "next/link";
import { PenLine } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import SignatureMaker from "./SignatureMaker";

const id = "sign-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function SignPdfPage() {
    return <main className="min-h-screen bg-gray-50 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
        <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl text-sm text-gray-700">
            <ol className="flex items-center gap-2">
                <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                <li aria-hidden="true">/</li><li aria-current="page" className="font-semibold text-gray-900">PDF Signer</li>
            </ol>
        </nav>
        <div className="mx-auto mt-10 max-w-5xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
            <header className="mb-8 text-center">
                <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-700"><PenLine className="size-8" aria-hidden="true" /></div>
                <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">PDF Signer &amp; E-Signature Maker</h1>
                <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">Draw or type your signature, or turn a photo of your handwriting into a transparent signature. Download it or place it on a PDF. Your files stay in your browser.</p>
            </header>
            <SignatureMaker />
        </div>
        <article className="mx-auto mt-6 max-w-5xl space-y-7 rounded-2xl border border-gray-100 bg-white p-5 text-gray-800 shadow-sm sm:p-10">
            <section>
                <h2 className="text-2xl font-bold text-gray-900">How to add a signature to a PDF</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                    <li>Draw your signature, type your name, or upload a clear photo of your signature.</li>
                    <li>Use the checkerboard preview to check transparency. For a photo, adjust the background threshold until the paper disappears and the full ink stroke is visible.</li>
                    <li>Open the PDF and go to the page that needs signing. Add the signature, drag it in place, and use width and position controls for fine adjustments.</li>
                    <li>Download the signed copy and open it to check all signed pages.</li>
                </ol>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">Example for a form with multiple signature lines</h2>
                <p className="mt-3 leading-relaxed">Make a transparent signature from a photo and place it on the first signature line. If other pages use the same position, use Copy signature and enter those page numbers. On pages with a different layout, place the signature separately and use the preview to check that it stays inside the signature area.</p>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">PDF signer questions</h2>
                <div className="mt-4 space-y-3">{faqs.map(({ q, a }) => <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 leading-relaxed">{a}</p>
                </details>)}</div>
            </section>
            <nav aria-label="Related tools" className="flex flex-wrap gap-4 border-t border-gray-200 pt-4 font-semibold text-red-800">
                <Link className="underline" href="/flatten-pdf">Flatten a filled PDF form</Link>
                <Link className="underline" href="/merge-pdf">Merge signed documents</Link>
            </nav>
        </article>
    </main>;
}
