import Link from "next/link";
import { Award } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import CertificateEditor from "./CertificateEditor";

const id = "certificate-maker";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function CertificateMakerPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">Certificate Maker</li>
                </ol>
            </nav>
            <div className="mx-auto mt-10 max-w-7xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                        <Award className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Certificate Maker</h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                        Design a certificate with 50 editable templates or start with a blank page. Add multilingual text, logos and seals, then save your design as a project, SVG, PNG or PDF. Your edits stay in your browser.
                    </p>
                </header>
                <CertificateEditor />
            </div>
            <article className="mx-auto mt-6 max-w-7xl space-y-7 rounded-2xl border border-gray-100 bg-white p-5 text-gray-800 shadow-sm sm:p-8">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to make a printable certificate</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>Choose a landscape or portrait template. Set the paper to A4 or US Letter before placing the elements.</li>
                        <li>Select the recipient layer and type the name. Use the Layers panel to edit the title, award description, date, and issuer.</li>
                        <li>Add a logo or a scanned signature as a PNG, JPG or WebP. Adjust its position, size and opacity in the layer settings.</li>
                        <li>Save an editable project file to reuse the design. For printing, use Save as PDF and choose the matching paper size and no margins if your print settings override the page setup.</li>
                    </ol>
                </section>
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Fonts for English, Tamil, Arabic and Hindi certificates</h2>
                    <p className="mt-3 leading-relaxed">Try Cinzel for a formal English heading and Cormorant Garamond or Great Vibes for an English name. Use Noto Serif Tamil or Catamaran for Tamil, Amiri or Noto Sans Arabic for Arabic, and Noto Serif Devanagari for Hindi. The editor also offers fonts for Bengali, Chinese, Japanese, Korean, Hebrew, Urdu and Thai. Use Device fonts for other scripts and check the preview for missing characters.</p>
                </section>
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Example for a bilingual workshop award</h2>
                    <p className="mt-3 leading-relaxed">Use a landscape template with an English workshop title and add a separate Tamil or Arabic line below it. Separate layers let you set each line’s font, direction and alignment. Leave enough room for the longest recipient name, then save the template as a project and import it before creating the next award.</p>
                </section>
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Certificate Maker questions</h2>
                    <div className="mt-4 space-y-3">
                        {faqs.map(({ q, a }) => <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                            <summary className="cursor-pointer font-semibold">{q}</summary>
                            <p className="mt-2 leading-relaxed">{a}</p>
                        </details>)}
                    </div>
                </section>
                <nav aria-label="Related tools" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-gray-200 pt-4 font-semibold text-red-800">
                    <Link className="underline" href="/qr-code-generator">Design a standalone QR code</Link>
                    <Link className="underline" href="/merge-pdf">Combine certificates into one PDF</Link>
                    <Link className="underline" href="/edit-pdf">Add a note to a saved PDF</Link>
                    <Link className="underline" href="/compress-pdf">Compress a certificate PDF</Link>
                </nav>
            </article>
        </main>
    );
}
