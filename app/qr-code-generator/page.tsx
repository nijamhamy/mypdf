import Link from "next/link";
import { QrCode } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import QrGenerator from "./QrGenerator";

const id = "qr-code-generator";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function QrCodeGeneratorPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
            <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">QR Code Generator</li>
                </ol>
            </nav>
            <div className="mx-auto mt-10 max-w-5xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-10">
                <header className="mb-8 text-center">
                    <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-700"><QrCode className="h-8 w-8" aria-hidden="true" /></div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">QR Code Generator</h1>
                    <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">Create a QR code for a website, contact, social profile, Wi-Fi network or location. Add a logo, check that the code scans and download a PNG or vector SVG.</p>
                </header>
                <QrGenerator />
            </div>
            <article className="mx-auto mt-6 max-w-5xl space-y-7 rounded-2xl border border-gray-100 bg-white p-5 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to make a custom QR code</h2>
                    <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>Choose the action people should take when they scan. For WhatsApp, include the international country code. For a contact card, enter the details the recipient should be able to save.</li>
                        <li>Choose dark modules, a light background and a clear margin. Add a small icon if it helps people recognize the destination.</li>
                        <li>Use Scan check before downloading. Choose SVG for print layouts and PNG for slides, documents or social posts.</li>
                    </ol>
                </section>
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Example for a printed event flyer</h2>
                    <p className="mt-3 leading-relaxed">Use a Website QR for the registration page and label it “Scan to register.” If you need a second code for directions, choose Location and enter the venue coordinates. Print a sample at the final size and test both codes with a phone.</p>
                </section>
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">QR Code Generator questions</h2>
                    <div className="mt-4 space-y-3">
                        {faqs.map(({ q, a }) => <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                            <summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 leading-relaxed">{a}</p>
                        </details>)}
                    </div>
                </section>
                <nav aria-label="Related tools" className="border-t border-gray-200 pt-4 font-semibold text-red-800">
                    <Link className="underline" href="/certificate-maker">Add a QR code to a certificate</Link>
                </nav>
            </article>
        </main>
    );
}
