import Link from "next/link";
import { Receipt } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import InvoiceMaker from "./InvoiceMaker";

const id = "invoice-maker";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function InvoiceMakerPage() {
    return <main className="min-h-screen bg-gray-50 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
        <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl text-sm text-gray-700">
            <ol className="flex items-center gap-2">
                <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="font-semibold text-gray-900">Invoice Maker</li>
            </ol>
        </nav>
        <div className="mx-auto mt-10 max-w-7xl rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-8">
            <header className="mb-8 text-center">
                <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-700"><Receipt className="h-8 w-8" aria-hidden="true" /></div>
                <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Invoice Maker</h1>
                <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                    Choose from 50 invoice templates, add your logo and set a payment stamp. Calculate discounts, tax and the balance due, then download the invoice as a PDF or image.
                </p>
            </header>
            <InvoiceMaker />
        </div>
        <article className="mx-auto mt-6 max-w-7xl space-y-7 rounded-2xl border border-gray-100 bg-white p-5 text-gray-800 shadow-sm sm:p-8">
            <section>
                <h2 className="text-2xl font-bold text-gray-900">How to make an invoice for a customer</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                    <li>Enter your business details, your customer’s details, and the invoice and due dates. Add a logo or purchase order reference if you use one.</li>
                    <li>Choose the invoice currency. Add an item for each product or service, then enter quantity, price, applicable tax and any item discount.</li>
                    <li>Set the invoice discount, shipping and any payment you have received. Add instructions for paying the remaining balance.</li>
                    <li>Check the preview and download the PDF. Save an editable project file if you expect to update the invoice.</li>
                </ol>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">Example with a discount and tax</h2>
                <p className="mt-3 leading-relaxed">For a price of USD 80.00 each and a quantity of 2, the subtotal is USD 160.00. A 10% item discount leaves USD 144.00. At an example tax rate of 5%, tax-exclusive pricing adds USD 7.20 for a total of USD 151.20. If the customer already paid USD 50.00, the remaining balance is USD 101.20.</p>
                <p className="mt-3 leading-relaxed">The editor rounds line amounts and tax to the currency’s minor unit using half-up rounding. With tax-inclusive pricing, the summary shows the tax already included in the price. Enter the rates and invoice details that apply to your transaction.</p>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">Invoice Maker questions</h2>
                <div className="mt-4 space-y-3">{faqs.map(({ q, a }) => <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 leading-relaxed">{a}</p>
                </details>)}</div>
            </section>
            <nav aria-label="Related tools" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-gray-200 pt-4 font-semibold text-red-800">
                <Link className="underline" href="/merge-pdf">Combine invoices into one PDF</Link>
                <Link className="underline" href="/compress-pdf">Compress an invoice PDF</Link>
                <Link className="underline" href="/qr-code-generator">Create a QR code for a payment link</Link>
            </nav>
        </article>
    </main>;
}
