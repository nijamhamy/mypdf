"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Columns3,
  Copy,
  Download,
  FileSpreadsheet,
  Loader2,
  Merge,
  Plus,
  RefreshCw,
  Replace,
  Search,
  ShieldCheck,
  Sliders,
  Trash2,
  Undo2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  ColumnSensitivity,
  ExtractedPageTable,
  ExtractionMode,
  PdfExtractionResult,
  TableExtractionOptions,
  buildCsvString,
  buildJsonString,
  buildXlsxBlob,
  combinePages,
  computeFinancialSummary,
  extractTablesFromPdf,
  parseNumericCell,
} from "@/lib/pdf-table-engine";

function colLetter(index: number): string {
  let letter = "";
  let n = index + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

export default function PdfToExcelClient() {
  const [fileName, setFileName] = useState<string>("");
  const [fileBuffer, setFileBuffer] = useState<ArrayBuffer | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Extraction options
  const [mode, setMode] = useState<ExtractionMode>("bank-statement");
  const [sensitivity, setSensitivity] = useState<ColumnSensitivity>("balanced");
  const [pageRange, setPageRange] = useState<string>("");
  const [stripRepeatedHeaders, setStripRepeatedHeaders] = useState<boolean>(true);
  const skipEmptyRows = true;
  const [numericCleanup, setNumericCleanup] = useState<boolean>(true);
  const [combineSheets, setCombineSheets] = useState<boolean>(true);

  // Result + editable state + undo history
  const [result, setResult] = useState<PdfExtractionResult | null>(null);
  const [pages, setPages] = useState<ExtractedPageTable[]>([]);
  const [undoStack, setUndoStack] = useState<ExtractedPageTable[][]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState<number>(-1); // -1 = combined
  const [searchFilter, setSearchFilter] = useState<string>("");
  const [showFindReplace, setShowFindReplace] = useState<boolean>(false);
  const [findText, setFindText] = useState<string>("");
  const [replaceText, setReplaceText] = useState<string>("");
  const [copiedTsv, setCopiedTsv] = useState(false);
  const [exportingXlsx, setExportingXlsx] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pushUndoAndSetPages = useCallback(
    (updater: (prev: ExtractedPageTable[]) => ExtractedPageTable[]) => {
      setPages((prev) => {
        setUndoStack((stack) => [...stack.slice(-19), prev]);
        return updater(prev);
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      setPages(previous);
      return stack.slice(0, -1);
    });
  }, []);

  const runExtraction = useCallback(
    async (buf: ArrayBuffer, opts: TableExtractionOptions) => {
      setBusy(true);
      setProgress(5);
      setError(null);
      try {
        const res = await extractTablesFromPdf(buf.slice(0), opts, (pct) => setProgress(pct));
        setResult(res);
        setPages(res.pages);
        setUndoStack([]);
        setActiveSheetIdx(combineSheets ? -1 : 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to parse PDF tables.");
      } finally {
        setBusy(false);
      }
    },
    [combineSheets]
  );

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        setError("Please select a valid PDF file.");
        return;
      }
      setError(null);
      setFileName(file.name.replace(/\.pdf$/i, "") || "statement");
      try {
        const buf = await file.arrayBuffer();
        setFileBuffer(buf);
        await runExtraction(buf, {
          mode,
          sensitivity,
          pageRange,
          stripRepeatedHeaders,
          skipEmptyRows,
          numericCleanup,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not read this PDF file.");
      }
    },
    [mode, numericCleanup, pageRange, runExtraction, sensitivity, skipEmptyRows, stripRepeatedHeaders]
  );

  const handleReExtract = useCallback(() => {
    if (!fileBuffer) return;
    void runExtraction(fileBuffer, {
      mode,
      sensitivity,
      pageRange,
      stripRepeatedHeaders,
      skipEmptyRows,
      numericCleanup,
    });
  }, [fileBuffer, mode, numericCleanup, pageRange, runExtraction, sensitivity, skipEmptyRows, stripRepeatedHeaders]);

  const combinedRows = useMemo(() => combinePages(pages), [pages]);

  const currentRows = useMemo(() => {
    if (pages.length === 0) return [];
    if (activeSheetIdx === -1) return combinedRows;
    return pages[activeSheetIdx]?.rows ?? [];
  }, [activeSheetIdx, combinedRows, pages]);

  const filteredIndexedRows = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return currentRows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row, idx }) => {
        if (!q || idx === 0) return true;
        return row.some((c) => c.toLowerCase().includes(q));
      });
  }, [currentRows, searchFilter]);

  const liveSummary = useMemo(() => computeFinancialSummary(pages), [pages]);

  const maxCols = useMemo(
    () => currentRows.reduce((m, r) => Math.max(m, r.length), 0),
    [currentRows]
  );

  // Live column sums for footer row
  const columnSums = useMemo(() => {
    const sums: Array<number | null> = new Array(maxCols).fill(null);
    for (let c = 0; c < maxCols; c++) {
      let count = 0;
      let sum = 0;
      for (let r = 1; r < currentRows.length; r++) {
        const val = parseNumericCell(currentRows[r]?.[c] ?? "");
        if (val !== null) {
          sum += val;
          count++;
        }
      }
      if (count >= 2) sums[c] = sum;
    }
    return sums;
  }, [currentRows, maxCols]);

  // Pure React-Strict-Mode-safe cell updater (offset initialized INSIDE updater!)
  const updateCell = useCallback(
    (rowIdx: number, colIdx: number, value: string) => {
      setPages((prev) => {
        if (activeSheetIdx === -1) {
          let offset = 0;
          return prev.map((p) => {
            const start = offset;
            offset += p.rows.length;
            if (rowIdx >= start && rowIdx < start + p.rows.length) {
              const localRow = rowIdx - start;
              const nextRows = p.rows.map((r, rI) => {
                if (rI !== localRow) return r;
                const copy = [...r];
                while (copy.length <= colIdx) copy.push("");
                copy[colIdx] = value;
                return copy;
              });
              return { ...p, rows: nextRows, colCount: Math.max(p.colCount, colIdx + 1) };
            }
            return p;
          });
        }
        return prev.map((p, pI) => {
          if (pI !== activeSheetIdx) return p;
          const nextRows = p.rows.map((r, rI) => {
            if (rI !== rowIdx) return r;
            const copy = [...r];
            while (copy.length <= colIdx) copy.push("");
            copy[colIdx] = value;
            return copy;
          });
          return { ...p, rows: nextRows, colCount: Math.max(p.colCount, colIdx + 1) };
        });
      });
    },
    [activeSheetIdx]
  );

  // Pure React-Strict-Mode-safe row deletion (offset initialized INSIDE updater!)
  const deleteRow = useCallback(
    (rowIdx: number) => {
      pushUndoAndSetPages((prev) => {
        if (activeSheetIdx === -1) {
          let offset = 0;
          return prev.map((p) => {
            const start = offset;
            offset += p.rows.length;
            if (rowIdx >= start && rowIdx < start + p.rows.length) {
              const localRow = rowIdx - start;
              return { ...p, rows: p.rows.filter((_, rI) => rI !== localRow) };
            }
            return p;
          });
        }
        return prev.map((p, pI) =>
          pI === activeSheetIdx
            ? { ...p, rows: p.rows.filter((_, rI) => rI !== rowIdx) }
            : p
        );
      });
    },
    [activeSheetIdx, pushUndoAndSetPages]
  );

  // Delete an entire column
  const deleteColumn = useCallback(
    (colIdx: number) => {
      pushUndoAndSetPages((prev) =>
        prev.map((p, pI) => {
          if (activeSheetIdx !== -1 && pI !== activeSheetIdx) return p;
          const nextRows = p.rows.map((r) => r.filter((_, cI) => cI !== colIdx));
          const colCount = nextRows.reduce((m, r) => Math.max(m, r.length), 0);
          return { ...p, rows: nextRows, colCount };
        })
      );
    },
    [activeSheetIdx, pushUndoAndSetPages]
  );

  // Merge column colIdx with colIdx + 1 (fixes split Debit/Credit header + value columns in 1 click!)
  const mergeWithNextColumn = useCallback(
    (colIdx: number) => {
      pushUndoAndSetPages((prev) =>
        prev.map((p, pI) => {
          if (activeSheetIdx !== -1 && pI !== activeSheetIdx) return p;
          const nextRows = p.rows.map((r) => {
            const a = (r[colIdx] ?? "").trim();
            const b = (r[colIdx + 1] ?? "").trim();
            const merged = a && b ? `${a} ${b}` : a || b;
            const out: string[] = [];
            for (let i = 0; i < r.length; i++) {
              if (i === colIdx) out.push(merged);
              else if (i === colIdx + 1) continue;
              else out.push(r[i]);
            }
            return out;
          });
          const colCount = nextRows.reduce((m, r) => Math.max(m, r.length), 0);
          return { ...p, rows: nextRows, colCount };
        })
      );
    },
    [activeSheetIdx, pushUndoAndSetPages]
  );

  // Add a blank row at bottom
  const addBlankRow = useCallback(() => {
    pushUndoAndSetPages((prev) => {
      if (prev.length === 0) return prev;
      const targetIdx = activeSheetIdx === -1 ? prev.length - 1 : activeSheetIdx;
      return prev.map((p, pI) => {
        if (pI !== targetIdx) return p;
        const cols = Math.max(1, maxCols, p.colCount);
        return { ...p, rows: [...p.rows, new Array<string>(cols).fill("")], colCount: cols };
      });
    });
  }, [activeSheetIdx, maxCols, pushUndoAndSetPages]);

  // Add a blank column at right
  const addBlankColumn = useCallback(() => {
    pushUndoAndSetPages((prev) =>
      prev.map((p, pI) => {
        if (activeSheetIdx !== -1 && pI !== activeSheetIdx) return p;
        const nextCols = Math.max(p.colCount, maxCols) + 1;
        const nextRows = p.rows.map((r, rIdx) => {
          const copy = [...r];
          while (copy.length < nextCols - 1) copy.push("");
          copy.push(rIdx === 0 ? `Column ${colLetter(nextCols - 1)}` : "");
          return copy;
        });
        return { ...p, rows: nextRows, colCount: nextCols };
      })
    );
  }, [activeSheetIdx, maxCols, pushUndoAndSetPages]);

  // Remove completely empty columns
  const removeEmptyColumns = useCallback(() => {
    pushUndoAndSetPages((prev) =>
      prev.map((p, pI) => {
        if (activeSheetIdx !== -1 && pI !== activeSheetIdx) return p;
        const cols = p.rows.reduce((m, r) => Math.max(m, r.length), 0);
        const keep: number[] = [];
        for (let c = 0; c < cols; c++) {
          if (p.rows.some((r) => (r[c] ?? "").trim().length > 0)) keep.push(c);
        }
        const nextRows = p.rows.map((r) => keep.map((c) => r[c] ?? ""));
        return { ...p, rows: nextRows, colCount: keep.length };
      })
    );
  }, [activeSheetIdx, pushUndoAndSetPages]);

  // Find & Replace across active sheet or all sheets
  const applyFindReplace = useCallback(() => {
    if (!findText) return;
    pushUndoAndSetPages((prev) =>
      prev.map((p, pI) => {
        if (activeSheetIdx !== -1 && pI !== activeSheetIdx) return p;
        return {
          ...p,
          rows: p.rows.map((r) => r.map((cell) => cell.split(findText).join(replaceText))),
        };
      })
    );
  }, [activeSheetIdx, findText, pushUndoAndSetPages, replaceText]);

  const handleDownloadXlsx = async () => {
    if (pages.length === 0) return;
    setExportingXlsx(true);
    try {
      const sheets = combineSheets
        ? [{ name: "All Tables", rows: combinedRows }]
        : pages.map((p) => ({ name: `Page ${p.pageNumber}`, rows: p.rows }));
      const blob = await buildXlsxBlob(sheets, numericCleanup);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileName}-tables.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setExportingXlsx(false);
    }
  };

  const handleDownloadCsv = () => {
    const rows = combineSheets ? combinedRows : currentRows;
    const csv = "\uFEFF" + buildCsvString(rows, ",");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}-tables.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadJson = () => {
    const rows = combineSheets ? combinedRows : currentRows;
    const json = buildJsonString(rows);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}-tables.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyTsv = async () => {
    const rows = combineSheets ? combinedRows : currentRows;
    const tsv = buildCsvString(rows, "\t");
    try {
      await navigator.clipboard.writeText(tsv);
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  return (
    <div className="space-y-6">
      {/* Privacy Trust Banner */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-950">
        <ShieldCheck className="size-4 shrink-0 text-emerald-700" />
        <span>
          100% Private Local Extraction: Your bank statements, invoices &amp; financial PDFs never leave your browser.
        </span>
      </div>

      {/* Upload Drop Zone (native <label> for 100% reliable file dialog across all browsers) */}
      <label
        htmlFor="pdf-to-excel-file-input"
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
        className={`block cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          dragActive
            ? "border-emerald-500 bg-emerald-50"
            : "border-gray-300 bg-gray-50/70 hover:border-emerald-400 hover:bg-emerald-50/40"
        }`}
      >
        <input
          id="pdf-to-excel-file-input"
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
        <div className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          <UploadCloud className="size-6" />
        </div>
        <p className="text-base font-bold text-gray-900">
          {fileName
            ? `Loaded: ${fileName}.pdf — Click or drop another PDF to replace`
            : "Click or Drop a Bank Statement, Invoice, or Table PDF here"}
        </p>
        <p className="mt-1 text-xs text-gray-600 sm:text-sm">
          Extracts rows &amp; columns privately into real Microsoft Excel (.xlsx), CSV, JSON, or Google Sheets paste
        </p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white shadow-sm">
          <UploadCloud className="size-4" />
          Choose PDF File
        </span>
      </label>

      {/* Extraction Controls Bar */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <Sliders className="size-4 text-emerald-700" />
            Table Parser Settings
          </h2>
          {fileBuffer && (
            <button
              type="button"
              disabled={busy}
              onClick={handleReExtract}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
              Re-Parse PDF
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-xs font-semibold text-gray-700">
            Extraction Mode
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as ExtractionMode)}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-900"
            >
              <option value="bank-statement">Bank Statement Mode (Merges wrapped descriptions)</option>
              <option value="smart-table">Smart Column Alignment (Invoices &amp; Reports)</option>
              <option value="raw-lines">Flexible Row Split (Keep all lines as-is)</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-gray-700">
            Column Gap Sensitivity
            <select
              value={sensitivity}
              onChange={(e) => setSensitivity(e.target.value as ColumnSensitivity)}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-900"
            >
              <option value="tight">Tight (Dense multi-column tables)</option>
              <option value="balanced">Balanced (Recommended)</option>
              <option value="wide">Wide (Fewer, wider columns)</option>
            </select>
          </label>

          <label className="block text-xs font-semibold text-gray-700">
            Page Range (Optional)
            <input
              type="text"
              placeholder="All pages (or e.g. 1-5, 8)"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-900"
            />
          </label>
        </div>

        <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-gray-700">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={stripRepeatedHeaders}
              onChange={(e) => setStripRepeatedHeaders(e.target.checked)}
              className="size-4 accent-emerald-600"
            />
            Strip repeated page headers/footers
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={numericCleanup}
              onChange={(e) => setNumericCleanup(e.target.checked)}
              className="size-4 accent-emerald-600"
            />
            Convert currency to real Excel numbers (for SUM formulas)
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={combineSheets}
              onChange={(e) => {
                const next = e.target.checked;
                setCombineSheets(next);
                setActiveSheetIdx(next ? -1 : 0);
              }}
              className="size-4 accent-emerald-600"
            />
            Combine all pages into 1 Excel sheet
          </label>
        </div>
      </div>

      {/* Busy / Error / Scanned Warning */}
      {busy && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 py-6 text-sm font-bold text-emerald-900">
          <Loader2 className="size-5 animate-spin text-emerald-700" />
          Extracting PDF coordinates &amp; aligning columns ({progress}%)...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {error}
        </div>
      )}

      {result?.isLikelyScanned && !busy && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 sm:text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">This PDF appears to be a scanned image (no embedded text layer).</p>
            <p className="mt-1">
              Digital bank statements and invoices convert directly here. For scanned paper photos, run our{" "}
              <Link href="/ocr-pdf-image" className="font-bold underline">
                OCR PDF &amp; Image Extractor
              </Link>{" "}
              first to create a searchable PDF, then bring it back here!
            </p>
          </div>
        </div>
      )}

      {/* Results & Advanced Interactive Editable Spreadsheet */}
      {result && pages.length > 0 && !busy && (
        <div className="space-y-4">
          {/* Live Metrics & Financial Audit Bar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-3 text-center shadow-sm">
              <p className="text-[11px] font-semibold text-gray-500">Extracted Rows</p>
              <p className="mt-0.5 text-lg font-extrabold text-gray-900">{combinedRows.length}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-3 text-center shadow-sm">
              <p className="text-[11px] font-semibold text-gray-500">Dated Transactions</p>
              <p className="mt-0.5 text-lg font-extrabold text-emerald-700">{liveSummary.dateRows}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-3 text-center shadow-sm">
              <p className="text-[11px] font-semibold text-gray-500">Numeric Cells Detected</p>
              <p className="mt-0.5 text-lg font-extrabold text-blue-700">{liveSummary.numericCells}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-3 text-center shadow-sm">
              <p className="text-[11px] font-semibold text-gray-500">Pages Processed</p>
              <p className="mt-0.5 text-lg font-extrabold text-gray-900">
                {result.processedPages.length} / {result.totalPages}
              </p>
            </div>
          </div>

          {/* Export Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exportingXlsx}
                onClick={() => void handleDownloadXlsx()}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-800 sm:text-sm"
              >
                {exportingXlsx ? <Loader2 className="size-4 animate-spin" /> : <FileSpreadsheet className="size-4" />}
                Download Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
              >
                <Download className="size-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-100"
              >
                <Download className="size-3.5" />
                JSON
              </button>
              <button
                type="button"
                onClick={() => void handleCopyTsv()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-100"
              >
                {copiedTsv ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                {copiedTsv ? "Copied for Sheets/Excel!" : "Copy for Google Sheets"}
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter rows..."
                className="w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-8 pr-3 text-xs text-gray-900"
              />
            </div>
          </div>

          {/* Sheet Tabs */}
          {pages.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveSheetIdx(-1)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  activeSheetIdx === -1
                    ? "bg-emerald-700 text-white"
                    : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                Combined ({combinedRows.length} rows)
              </button>
              {pages.map((p, idx) => (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => setActiveSheetIdx(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    activeSheetIdx === idx
                      ? "bg-emerald-700 text-white"
                      : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  Page {p.pageNumber} ({p.rows.length})
                </button>
              ))}
            </div>
          )}

          {/* Advanced Spreadsheet Editor Toolbar */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={undoStack.length === 0}
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                >
                  <Undo2 className="size-3.5" />
                  Undo ({undoStack.length})
                </button>
                <button
                  type="button"
                  onClick={addBlankRow}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  <Plus className="size-3.5" />
                  Add Row
                </button>
                <button
                  type="button"
                  onClick={addBlankColumn}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  <Columns3 className="size-3.5" />
                  Add Column
                </button>
                <button
                  type="button"
                  onClick={removeEmptyColumns}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  Clean Empty Cols
                </button>
                <button
                  type="button"
                  onClick={() => setShowFindReplace((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                    showFindReplace
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Replace className="size-3.5" />
                  Find &amp; Replace
                </button>
              </div>
              <span className="text-[11px] font-medium text-gray-500">
                Tip: Use <strong>Merge</strong> on a column header to combine split Debit/Credit columns
              </span>
            </div>

            {showFindReplace && (
              <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-emerald-50/40 px-3 py-2 text-xs">
                <input
                  type="text"
                  placeholder="Find text (e.g. USD )"
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-900"
                />
                <input
                  type="text"
                  placeholder="Replace with..."
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-900"
                />
                <button
                  type="button"
                  onClick={applyFindReplace}
                  className="rounded-lg bg-emerald-700 px-3 py-1 font-bold text-white hover:bg-emerald-800"
                >
                  Replace All
                </button>
              </div>
            )}

            {/* Editable Spreadsheet Table */}
            <div className="max-h-[520px] overflow-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 bg-emerald-800 text-white">
                  <tr>
                    <th className="w-10 border-r border-emerald-700 px-2 py-2 text-center font-mono">#</th>
                    {Array.from({ length: maxCols }, (_, cIdx) => (
                      <th key={cIdx} className="min-w-[130px] border-r border-emerald-700 px-2 py-2 font-bold">
                        <div className="flex items-center justify-between gap-1">
                          <span>Col {colLetter(cIdx)}</span>
                          <div className="flex items-center gap-0.5">
                            {cIdx < maxCols - 1 && (
                              <button
                                type="button"
                                title={`Merge Col ${colLetter(cIdx)} with Col ${colLetter(cIdx + 1)}`}
                                onClick={() => mergeWithNextColumn(cIdx)}
                                className="rounded p-0.5 text-emerald-200 hover:bg-emerald-700 hover:text-white"
                              >
                                <Merge className="size-3.5" />
                              </button>
                            )}
                            {maxCols > 1 && (
                              <button
                                type="button"
                                title={`Delete Col ${colLetter(cIdx)}`}
                                onClick={() => deleteColumn(cIdx)}
                                className="rounded p-0.5 text-emerald-200 hover:bg-red-600 hover:text-white"
                              >
                                <X className="size-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </th>
                    ))}
                    <th className="w-10 px-2 py-2 text-center">Del</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIndexedRows.slice(0, 300).map(({ row, idx }) => (
                    <tr
                      key={idx}
                      className={`border-b border-gray-100 ${
                        idx === 0 ? "bg-emerald-50/70 font-semibold" : "hover:bg-gray-50"
                      }`}
                    >
                      <td className="border-r border-gray-200 bg-gray-50 px-2 py-1 text-center font-mono text-[11px] text-gray-500">
                        {idx + 1}
                      </td>
                      {Array.from({ length: maxCols }, (_, cIdx) => {
                        const val = row[cIdx] ?? "";
                        const isNum = idx > 0 && parseNumericCell(val) !== null;
                        return (
                          <td key={cIdx} className="border-r border-gray-100 p-0">
                            <input
                              type="text"
                              value={val}
                              onChange={(e) => updateCell(idx, cIdx, e.target.value)}
                              className={`w-full bg-transparent px-2.5 py-1.5 text-xs tabular-nums text-gray-900 focus:bg-sky-50 focus:outline-none ${
                                isNum ? "text-right font-medium" : "text-left"
                              }`}
                            />
                          </td>
                        );
                      })}
                      <td className="px-1.5 py-1 text-center">
                        <button
                          type="button"
                          title="Delete row"
                          onClick={() => deleteRow(idx)}
                          className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {/* Live Auto-SUM Footer Row */}
                {columnSums.some((s) => s !== null) && (
                  <tfoot className="sticky bottom-0 border-t-2 border-emerald-200 bg-emerald-50 font-mono text-xs font-extrabold text-emerald-950">
                    <tr>
                      <td className="border-r border-emerald-200 px-2 py-2 text-center">Σ</td>
                      {columnSums.map((sum, cIdx) => (
                        <td key={cIdx} className="border-r border-emerald-200 px-2.5 py-2 text-right">
                          {sum !== null
                            ? sum.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : ""}
                        </td>
                      ))}
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
              {filteredIndexedRows.length > 300 && (
                <p className="border-t border-gray-200 bg-gray-50 px-4 py-2 text-center text-xs font-semibold text-gray-600">
                  Showing first 300 of {filteredIndexedRows.length} rows in preview — all {filteredIndexedRows.length} rows are included in Excel/CSV/JSON downloads.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
