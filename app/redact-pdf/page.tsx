import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import RedactPdfClient from "./RedactPdfClient";

const id = "redact-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function RedactPdfPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">Redact PDF</li>
                </ol>
            </nav>

            <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                        <ShieldAlert className="size-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        Redact PDF Permanently — Black Out Sensitive Information
                    </h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                        Permanently black out bank account numbers, addresses, signatures, or confidential clauses in your PDF.
                        Redacted pages are burned into flat images so hidden text can never be selected or recovered — 100% locally in your browser.
                    </p>
                </header>
                <RedactPdfClient />
            </div>

            <article className="mx-auto mt-8 max-w-6xl space-y-7 rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Why true redaction matters (not just drawing a black box)</h2>
                    <p className="mt-3 leading-relaxed">
                        Drawing an ordinary black rectangle over text in a basic PDF editor only hides it visually—anyone can
                        still drag their cursor across the box and copy-paste the secret text underneath. Our Redact PDF tool
                        permanently rasterizes every redacted page at 200 DPI with the blackout burned into the pixels, while
                        keeping unredacted pages crisp and untouched.
                    </p>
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
                    <Link className="underline" href="/flatten-pdf">Flatten PDF Forms</Link>
                    <Link className="underline" href="/sign-pdf">Sign PDF</Link>
                    <Link className="underline" href="/compare-pdf">Compare Two PDFs</Link>
                </nav>
            </article>
        </main>
    );
}
