import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import ToolSeoContent from "@/components/ToolSeoContent";
import SanitizePdfClient from "./SanitizePdfClient";

const id = "sanitize-pdf";
export const metadata = toolMetadata(id);

export default function SanitizePdfPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }}
      />

      <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/" className="font-medium text-red-800 hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-gray-900">
            PDF Privacy Scrubber &amp; Metadata Audit
          </li>
        </ol>
      </nav>

      <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
        <header className="mb-6 text-center">
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <ShieldCheck className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            PDF Privacy Scrubber &amp; Forensic Metadata Audit
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl leading-relaxed text-gray-600">
            Inspect and permanently remove hidden Author names, Creator software fingerprints, XMP edit history,
            sticky-note comments, embedded JavaScript, tracking hyperlinks, and hidden attachments from any PDF —
            100% offline in your browser with zero server uploads.
          </p>
        </header>

        <SanitizePdfClient />
      </div>

      <ToolSeoContent
        id={id}
        steps={[
          "Drop any confidential PDF (contract, legal filing, resume, tax document, or report) into the local audit zone.",
          "Review your instant 0–100 Forensic Privacy Risk Score, exposed metadata fields, hidden XMP streams, comments, external URLs, and scripts.",
          "Pick a 1-click preset (Maximum Stealth, Resume / HR Safe, or Legal / Court Filing) or toggle individual scrubbing rules.",
          "Click Sanitize & Scrub PDF Now to verify the After-Sanitization risk score and download your forensically clean PDF and audit report.",
        ]}
      />
    </main>
  );
}
