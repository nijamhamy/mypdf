import Link from "next/link";
import { BookOpen } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import BookletNupClient from "./BookletNupClient";

const id = "booklet-nup-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function BookletNupPdfPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">Booklet &amp; N-Up PDF Printer</li>
                </ol>
            </nav>

            <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                        <BookOpen className="size-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        Booklet &amp; N-Up PDF Printer (2-Up, 4-Up, 6-Up, 9-Up)
                    </h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                        Arrange PDF pages into a ready-to-fold saddle-stitch booklet or combine 2, 4, 6, or 9 pages onto a single
                        A4 or US Letter sheet to save paper and ink — vector-sharp and 100% browser-based.
                    </p>
                </header>
                <BookletNupClient />
            </div>

            <article className="mx-auto mt-8 max-w-6xl space-y-7 rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to print a saddle-stitch booklet at home</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>Upload your PDF and choose <strong>Booklet (Saddle-Stitch)</strong>. The tool automatically pads the document to a multiple of 4 pages and reorders pages for folding.</li>
                        <li>Download the imposed PDF and open it in your printer dialog.</li>
                        <li>Enable <strong>Double-sided (Duplex) printing</strong> and select <strong>Flip on short edge</strong>.</li>
                        <li>Stack the printed pages, fold them down the center, and staple along the spine.</li>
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
                    <Link className="underline" href="/black-white-pdf">Black &amp; White PDF Book Converter</Link>
                    <Link className="underline" href="/crop-pdf">Crop PDF Margins</Link>
                    <Link className="underline" href="/page-numbers">Add Page Numbers</Link>
                </nav>
            </article>
        </main>
    );
}
