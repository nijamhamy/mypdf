import Link from "next/link";
import { ScanLine } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import PaperLumaClient from "./PaperLumaClient";

const toolId = "paperluma-scan";
const faqs = TOOLS.find((tool) => tool.id === toolId)?.faqs ?? [];

export const metadata = toolMetadata(toolId);

export default function PaperLumaScanPage() {
    return (
        <main className="min-h-screen bg-gray-50">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(toolId)) }} />
            <div className="px-4 pt-6 sm:px-6 lg:px-8">
                <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl text-sm text-gray-700">
                    <ol className="flex items-center gap-2">
                        <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">PaperLuma Scan</li>
                    </ol>
                </nav>
            </div>
            <div className="px-4 py-10 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-10">
                    <header className="mb-8 text-center">
                        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                            <ScanLine className="h-8 w-8" aria-hidden="true" />
                        </div>
                        <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">PaperLuma Scan</h1>
                        <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">Turn document photos into a single PDF. Straighten the page, clean up shadows and apply the same filter to up to 250 photos. Your photos stay on your device.</p>
                    </header>
                    <PaperLumaClient />
                </div>

                <article className="mx-auto mt-6 max-w-5xl space-y-8 rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                    <section aria-labelledby="scan-phone-photos">
                        <h2 id="scan-phone-photos" className="text-2xl font-bold">How to scan paper documents from phone photos</h2>
                        <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed">
                            <li>Use your phone’s camera to take one photo per page. Lay the paper flat on a contrasting surface, use even light and leave a little room around all four edges.</li>
                            <li>Choose the saved photos from your gallery. Pick a page in the preview and check the automatic crop. Move the four corners if the page blends into the table or is partly covered by a shadow.</li>
                            <li>Choose a filter and adjust brightness or contrast. Use <strong>Apply filter and adjustments to all</strong> for photos taken under similar lighting.</li>
                            <li>Put the pages in order, optionally draw a signature on a page, then choose <strong>Fit to A4</strong> for printing and download the PDF.</li>
                        </ol>
                    </section>
                    <section aria-labelledby="scan-filter-guide">
                        <h2 id="scan-filter-guide" className="text-2xl font-bold">Which scan filter should you use?</h2>
                        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div><dt className="font-semibold">Original, Light or Enhance</dt><dd className="mt-1">Keep color stamps and highlights. Use Light for a dim photo or Enhance for stronger contrast.</dd></div>
                            <div><dt className="font-semibold">No Shadow or Magic Pro</dt><dd className="mt-1">Lift an uneven paper background with No Shadow. Use Magic Pro when you also want stronger contrast.</dd></div>
                            <div><dt className="font-semibold">B&amp;W, B&amp;W Eco or Grayscale</dt><dd className="mt-1">Use B&amp;W for bold printed text, B&amp;W Eco for softer dark ink, or Grayscale to preserve shading in diagrams and pencil notes.</dd></div>
                            <div><dt className="font-semibold">Blue Ink</dt><dd className="mt-1">Give dark markings a blue tone on a light background. Keep Original when ink color has to match the source.</dd></div>
                        </dl>
                    </section>
                    <section aria-labelledby="scan-receipts">
                        <h2 id="scan-receipts" className="text-2xl font-bold">Example for a batch of expense receipts</h2>
                        <p className="mt-3 leading-relaxed">Try No Shadow on a receipt with a dark edge and inspect the total and transaction date. If it looks good, apply the filter to the batch, then use Grayscale on any receipts with faint text. Put a signed expense cover page first and use A4 for a consistent print size. Open the finished PDF and count the pages before sending it.</p>
                    </section>
                    <section aria-labelledby="scan-faqs">
                        <h2 id="scan-faqs" className="text-2xl font-bold">Document scanner questions</h2>
                        <div className="mt-4 space-y-3">
                            {faqs.map(({ q, a }) => (
                                <details key={q} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <summary className="cursor-pointer font-semibold">{q}</summary>
                                    <p className="mt-2 leading-relaxed">{a}</p>
                                </details>
                            ))}
                        </div>
                    </section>
                    <nav aria-label="Related PDF tools" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-200 pt-4 font-semibold text-red-800">
                        <Link className="underline" href="/pdf-to-word">Extract text from a scanned PDF</Link>
                        <Link className="underline" href="/compress-pdf">Compress a scanned PDF</Link>
                        <Link className="underline" href="/jpg-to-pdf">Convert photos directly to PDF</Link>
                    </nav>
                </article>
            </div>
        </main>
    );
}
