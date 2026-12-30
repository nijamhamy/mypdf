import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import ToolSeoContent from "@/components/ToolSeoContent";
import PdfToExcelClient from "./PdfToExcelClient";

const id = "pdf-to-excel";
export const metadata = toolMetadata(id);

const thCls = "border-b border-gray-200 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-900";
const tdCls = "border-b border-gray-100 px-3 py-2 align-top text-gray-800";

export default function PdfToExcelPage() {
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
            PDF to Excel &amp; Bank Statement Converter
          </li>
        </ol>
      </nav>

      <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
        <header className="mb-6 text-center">
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <FileSpreadsheet className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Private PDF to Excel &amp; Bank Statement Converter (.XLSX / .CSV)
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl leading-relaxed text-gray-600">
            Extract tables from bank statements, invoices, financial reports, and price lists into clean Microsoft Excel
            (.xlsx), CSV, JSON, or Google Sheets — with live cell editing, multi-page header cleanup, and real numeric
            formatting, 100% locally in your browser with zero server uploads.
          </p>
        </header>

        <PdfToExcelClient />
      </div>

      {/* Export Format Comparison */}
      <section className="mx-auto mt-8 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-10">
        <h2 className="text-2xl font-bold text-gray-900">Why convert bank statements locally?</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={thCls}>Feature</th>
                <th className={thCls}>mypdf.site (Browser-Only)</th>
                <th className={thCls}>Typical Cloud Converters</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={tdCls}><strong>Bank Account Privacy</strong></td>
                <td className={tdCls}>100% local in your browser tab — zero files ever uploaded.</td>
                <td className={tdCls}>Uploads your private statements to remote third-party servers.</td>
              </tr>
              <tr>
                <td className={tdCls}><strong>Excel Numeric Formulas</strong></td>
                <td className={tdCls}>Auto-converts amounts (e.g. $1,250.00, (45.00), DR/CR) to real Excel numbers.</td>
                <td className={tdCls}>Often exports numbers as text so SUM() formulas break.</td>
              </tr>
              <tr>
                <td className={tdCls}><strong>Multi-Page Statement Cleanup</strong></td>
                <td className={tdCls}>Strips repeated page headers/footers &amp; merges wrapped descriptions.</td>
                <td className={tdCls}>Repeats bank headers in the middle of your spreadsheet.</td>
              </tr>
              <tr>
                <td className={tdCls}><strong>Live Editing Before Download</strong></td>
                <td className={tdCls}>Edit cells, delete noise rows, filter, or copy straight to Google Sheets.</td>
                <td className={tdCls}>Blind download — requires fixing errors afterwards.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <ToolSeoContent
        id={id}
        steps={[
          "Drop any digital PDF bank statement, invoice, or financial report into the drop zone—nothing is uploaded to a server.",
          "Choose Bank Statement Mode (merges wrapped descriptions) or Smart Column Alignment, and adjust Column Gap Sensitivity if needed.",
          "Review the extracted rows in the live spreadsheet preview: click any cell to edit, or click the trash icon to remove unwanted header/footer rows.",
          "Choose whether to combine all PDF pages into one unified Excel sheet or keep each PDF page on its own worksheet tab.",
          "Download a real Microsoft Excel (.xlsx) workbook, UTF-8 CSV, structured JSON, or click Copy for Google Sheets.",
        ]}
      />
    </main>
  );
}
