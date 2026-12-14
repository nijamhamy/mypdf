import Link from "next/link";
import { Moon } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import DarkModePdfClient from "./DarkModePdfClient";

const id = "dark-mode-pdf";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function DarkModePdfPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">Dark Mode PDF Inverter</li>
                </ol>
            </nav>

            <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-slate-900 text-amber-300">
                        <Moon className="size-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        Dark Mode &amp; Invert PDF Converter for Night Reading
                    </h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                        Convert bright white PDF textbooks, research papers, and slides into eye-friendly OLED Black, Soft Charcoal,
                        Midnight Blue, Amber Night, or Warm Sepia PDFs — with smart photo preservation and 100% browser privacy.
                    </p>
                </header>
                <DarkModePdfClient />
            </div>

            <article className="mx-auto mt-8 max-w-6xl space-y-7 rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to convert a PDF to Dark Mode</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>Drop any PDF textbook, lecture slide deck, or document into the tool. Your file stays on your device.</li>
                        <li>Choose a night reading theme: <strong>OLED Pure Black</strong> for battery savings on AMOLED tablets, <strong>Soft Charcoal</strong> or <strong>Midnight Blue</strong> for reduced eye strain, <strong>Amber Night</strong> for minimal blue light, or <strong>Warm Sepia</strong> for a Kindle paper feel.</li>
                        <li>Keep <strong>Smart-preserve color photos &amp; diagrams</strong> enabled so charts and medical/science images stay natural instead of turning into photo negatives.</li>
                        <li>Use <strong>Compare Original</strong> to inspect any page, pick your DPI, and download your new Dark Mode PDF.</li>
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
                    <Link className="underline" href="/black-white-pdf">Black &amp; White PDF for Printing</Link>
                    <Link className="underline" href="/crop-pdf">Crop PDF Margins for Tablets</Link>
                    <Link className="underline" href="/compress-pdf">Compress PDF</Link>
                </nav>
            </article>
        </main>
    );
}
