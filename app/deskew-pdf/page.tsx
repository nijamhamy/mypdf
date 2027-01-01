import Link from "next/link";
import { Compass } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import ToolSeoContent from "@/components/ToolSeoContent";
import DeskewPdfClient from "./DeskewPdfClient";

const id = "deskew-pdf";
export const metadata = toolMetadata(id);

export default function DeskewPdfPage() {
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
            Auto-Deskew &amp; Straighten PDF Scans
          </li>
        </ol>
      </nav>

      <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
        <header className="mb-6 text-center">
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-700">
            <Compass className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Auto-Deskew &amp; Straighten Crooked PDF Scans
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl leading-relaxed text-gray-600">
            Automatically detect and fix crooked or tilted scanned PDF pages (-12° to +12°), clean dark scanner edges,
            and boost scan crispness — 100% locally in your browser with zero uploads.
          </p>
        </header>

        <DeskewPdfClient />
      </div>

      <ToolSeoContent
        id={id}
        steps={[
          "Drop any crooked or tilted scanned PDF into the local drop zone.",
          "Inspect the instant Before / After Page 1 preview with the automatically detected tilt angle (or switch to Manual Angle for 0.1° precision).",
          "Optionally keep contrast enhancement and dark scanner border cleanup enabled.",
          "Click Auto-Deskew All Pages and download your perfectly straightened PDF.",
        ]}
      />
    </main>
  );
}
