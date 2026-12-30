import Link from "next/link";
import { BookMarked } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import ToolSeoContent from "@/components/ToolSeoContent";
import PdfBookmarksClient from "./PdfBookmarksClient";

const id = "pdf-bookmarks";
export const metadata = toolMetadata(id);

export default function PdfBookmarksPage() {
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
            PDF Bookmark &amp; Table of Contents Editor
          </li>
        </ol>
      </nav>

      <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
        <header className="mb-6 text-center">
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <BookMarked className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            PDF Bookmark &amp; Clickable Table of Contents Editor
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl leading-relaxed text-gray-600">
            Add, edit, nest, reorder, or auto-detect PDF chapter bookmarks and insert a clickable Table of Contents
            page at Page 1 — free alternative to Adobe Acrobat Pro, 100% locally in your browser.
          </p>
        </header>

        <PdfBookmarksClient />
      </div>

      <ToolSeoContent
        id={id}
        steps={[
          "Drop your eBook, thesis, legal binder, or report PDF into the editor—existing PDF bookmarks are loaded automatically.",
          "Click Auto-Detect Headings to scan chapter titles and font sizes automatically, or build your own outline with + Add, Bulk Paste, or the Page-Interval generator.",
          "Use the Indent/Outdent arrows to create 3-level nested chapters (H1 → H2 → H3) and reorder entries freely.",
          "Optionally keep 'Insert clickable Table of Contents page at Page 1' enabled, then click Build Bookmarked PDF to download.",
        ]}
      />
    </main>
  );
}
