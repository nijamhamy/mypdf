"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  Check,
  Copy,
  Download,
  FilePlus2,
  Indent,
  ListTree,
  Loader2,
  Outdent,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  BookmarkNode,
  autoDetectHeadings,
  bmUid,
  parseBulkOutlineText,
  readPdfBookmarks,
  savePdfWithBookmarks,
} from "@/lib/pdf-bookmarks-engine";
import { formatBytes } from "@/lib/pdf-utils";

export default function PdfBookmarksClient() {
  const [fileName, setFileName] = useState("");
  const [fileBuffer, setFileBuffer] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const [bookmarks, setBookmarks] = useState<BookmarkNode[]>([]);
  const [busy, setBusy] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [detectPct, setDetectPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // TOC Page insertion options
  const [insertTocPage, setInsertTocPage] = useState(true);
  const [tocTitle, setTocTitle] = useState("Table of Contents");

  // Bulk import & interval generator
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState(
    "Chapter 1: Introduction | 1\n  1.1 Overview | 2\n  1.2 Goals | 4\nChapter 2: Main Content | 6"
  );
  const [intervalStep, setIntervalStep] = useState(5);

  // Output download URL
  const [outUrl, setOutUrl] = useState<string | null>(null);
  const [outSize, setOutSize] = useState(0);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [outUrl]);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setError("Please select a valid PDF file.");
      return;
    }
    setBusy(true);
    setError(null);
    setStatusNote(null);
    setOutUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFileName(file.name);

    try {
      const buf = await file.arrayBuffer();
      setFileBuffer(buf);
      const { pageCount: count, bookmarks: existing } = await readPdfBookmarks(buf.slice(0));
      setPageCount(count);
      setBookmarks(existing);
      if (existing.length > 0) {
        setStatusNote(`Loaded ${existing.length} existing bookmark(s) from this PDF.`);
      } else {
        setStatusNote(`Loaded ${count}-page PDF (no existing bookmarks). Click "Auto-Detect Headings" or add your own!`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this PDF file.");
    } finally {
      setBusy(false);
    }
  }, []);

  const handleAutoDetect = useCallback(async () => {
    if (!fileBuffer) return;
    setDetecting(true);
    setDetectPct(5);
    setError(null);
    try {
      const found = await autoDetectHeadings(fileBuffer.slice(0), (p) => setDetectPct(p));
      if (found.length === 0) {
        setStatusNote("No distinct large headings found automatically—try adding bookmarks manually or by page interval.");
      } else {
        setBookmarks(found);
        setStatusNote(`Auto-detected ${found.length} chapter/heading bookmarks! Edit, indent, or reorder below.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Heading scan failed.");
    } finally {
      setDetecting(false);
    }
  }, [fileBuffer]);

  const handleGenerateEveryN = () => {
    if (pageCount <= 0) return;
    const step = Math.max(1, Math.min(pageCount, intervalStep));
    const list: BookmarkNode[] = [];
    for (let p = 1; p <= pageCount; p += step) {
      list.push({ id: bmUid(), title: `Section — Page ${p}`, page: p, level: 0 });
    }
    setBookmarks(list);
    setStatusNote(`Generated ${list.length} bookmarks every ${step} page(s).`);
  };

  const handleApplyBulk = () => {
    const parsed = parseBulkOutlineText(bulkText, Math.max(1, pageCount));
    if (parsed.length > 0) {
      setBookmarks(parsed);
      setShowBulkModal(false);
      setStatusNote(`Imported ${parsed.length} bookmarks from text outline.`);
    }
  };

  const addBookmark = () => {
    const lastPage = bookmarks[bookmarks.length - 1]?.page ?? 1;
    setBookmarks((prev) => [
      ...prev,
      {
        id: bmUid(),
        title: `Chapter ${prev.length + 1}`,
        page: Math.min(Math.max(1, pageCount), lastPage),
        level: 0,
      },
    ]);
  };

  const updateBookmark = (id: string, patch: Partial<BookmarkNode>) => {
    setBookmarks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBookmark = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= bookmarks.length) return;
    setBookmarks((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const removeBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleSavePdf = async () => {
    if (!fileBuffer) return;
    setSaving(true);
    setError(null);
    try {
      const bytes = await savePdfWithBookmarks(fileBuffer.slice(0), bookmarks, {
        insertTocPage,
        tocTitle,
      });
      const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setOutSize(blob.size);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save PDF with bookmarks.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyMarkdownToc = async () => {
    const md = bookmarks
      .map((b) => `${"  ".repeat(b.level)}- **${b.title}** — Page ${b.page}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  const outFilename = `${fileName.replace(/\.pdf$/i, "") || "document"}-bookmarked.pdf`;

  return (
    <div className="space-y-6">
      {/* Privacy Banner */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-950">
        <ShieldCheck className="size-4 shrink-0 text-blue-700" />
        <span>
          100% Browser-Only PDF Outline Editor: Works in Chrome, Adobe Acrobat, Apple Preview, Kindle &amp; GoodNotes — zero uploads.
        </span>
      </div>

      {/* Native <label> Upload Drop Zone */}
      <label
        htmlFor="pdf-bookmarks-file-input"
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
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 bg-gray-50/70 hover:border-blue-400 hover:bg-blue-50/40"
        }`}
      >
        <input
          id="pdf-bookmarks-file-input"
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
        <div className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
          <UploadCloud className="size-6" />
        </div>
        <p className="text-base font-bold text-gray-900">
          {fileName
            ? `Loaded: ${fileName} (${pageCount} pages) — Click or drop another PDF`
            : "Click or Drop an eBook, Thesis, Legal Binder, or Report PDF"}
        </p>
        <p className="mt-1 text-xs text-gray-600 sm:text-sm">
          Edit existing bookmarks, auto-detect chapter headings, and optionally insert a clickable Table of Contents page
        </p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-extrabold text-white shadow-sm">
          <UploadCloud className="size-4" />
          Choose PDF File
        </span>
      </label>

      {busy && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 py-6 text-sm font-bold text-blue-900">
          <Loader2 className="size-5 animate-spin text-blue-700" />
          Reading PDF structure &amp; existing bookmarks...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {error}
        </div>
      )}

      {statusNote && !busy && (
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-2.5 text-xs font-semibold text-blue-900">
          {statusNote}
        </div>
      )}

      {/* Main Bookmark Studio Workspace */}
      {fileBuffer && !busy && (
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.75fr]">
          {/* Left: Bookmark Tree Editor */}
          <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <ListTree className="size-4 text-blue-700" />
                Bookmarks &amp; Outline ({bookmarks.length})
              </h2>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={detecting}
                  onClick={() => void handleAutoDetect()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {detecting ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Scanning ({detectPct}%)
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-3.5" />
                      Auto-Detect Headings
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={addBookmark}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-100"
                >
                  <Plus className="size-3.5" />
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkModal((v) => !v)}
                  className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  Bulk Paste
                </button>
                {bookmarks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBookmarks([])}
                    className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Bulk Outline Paste Drawer */}
            {showBulkModal && (
              <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/50 p-3">
                <p className="text-xs font-semibold text-blue-950">
                  Paste one bookmark per line as <code>Title | Page</code> (indent with 2 spaces for sub-sections):
                </p>
                <textarea
                  rows={4}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white p-2 font-mono text-xs text-gray-900"
                />
                <button
                  type="button"
                  onClick={handleApplyBulk}
                  className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                >
                  Apply Bulk Outline
                </button>
              </div>
            )}

            {/* Bookmark Rows */}
            {bookmarks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-xs text-gray-600">
                No bookmarks yet. Click <strong>Auto-Detect Headings</strong> to scan chapters automatically, or click{" "}
                <strong>+ Add</strong> to build your own Table of Contents.
              </div>
            ) : (
              <ul className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
                {bookmarks.map((bm, idx) => (
                  <li
                    key={bm.id}
                    style={{ marginLeft: `${bm.level * 22}px` }}
                    className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50/70 p-2 sm:flex-nowrap"
                  >
                    <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-800">
                      H{bm.level + 1}
                    </span>
                    <input
                      type="text"
                      value={bm.title}
                      onChange={(e) => updateBookmark(bm.id, { title: e.target.value })}
                      className="min-w-[140px] flex-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-900"
                      placeholder="Bookmark title"
                    />
                    <label className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-gray-600">
                      Pg
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, pageCount)}
                        value={bm.page}
                        onChange={(e) =>
                          updateBookmark(bm.id, {
                            page: Math.max(1, Math.min(pageCount, Number(e.target.value) || 1)),
                          })
                        }
                        className="w-14 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-center font-mono text-xs font-bold text-gray-900"
                      />
                    </label>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        title="Outdent (Promote level)"
                        disabled={bm.level === 0}
                        onClick={() =>
                          updateBookmark(bm.id, { level: Math.max(0, bm.level - 1) as 0 | 1 | 2 })
                        }
                        className="rounded p-1 text-gray-600 hover:bg-gray-200 disabled:opacity-30"
                      >
                        <Outdent className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Indent (Make sub-chapter)"
                        disabled={bm.level === 2}
                        onClick={() =>
                          updateBookmark(bm.id, { level: Math.min(2, bm.level + 1) as 0 | 1 | 2 })
                        }
                        className="rounded p-1 text-gray-600 hover:bg-gray-200 disabled:opacity-30"
                      >
                        <Indent className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Move Up"
                        disabled={idx === 0}
                        onClick={() => moveBookmark(idx, -1)}
                        className="rounded p-1 text-gray-600 hover:bg-gray-200 disabled:opacity-30"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Move Down"
                        disabled={idx === bookmarks.length - 1}
                        onClick={() => moveBookmark(idx, 1)}
                        className="rounded p-1 text-gray-600 hover:bg-gray-200 disabled:opacity-30"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Remove bookmark"
                        onClick={() => removeBookmark(bm.id)}
                        className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Right: TOC Insertion, Quick Generator & Save */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <FilePlus2 className="size-4 text-blue-700" />
                Clickable Table of Contents Page
              </h2>

              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-xs font-semibold text-gray-800">
                <input
                  type="checkbox"
                  checked={insertTocPage}
                  onChange={(e) => setInsertTocPage(e.target.checked)}
                  className="mt-0.5 size-4 accent-blue-600"
                />
                <span>
                  Insert a styled, clickable Table of Contents page at Page 1 (automatically shifts bookmark page targets)
                </span>
              </label>

              {insertTocPage && (
                <label className="mt-3 block text-xs font-semibold text-gray-700">
                  TOC Page Heading
                  <input
                    type="text"
                    value={tocTitle}
                    onChange={(e) => setTocTitle(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs text-gray-900"
                  />
                </label>
              )}

              {/* Quick Interval Generator */}
              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="text-xs font-bold text-gray-700">Quick Page-Interval Generator</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-gray-600">Every</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, pageCount)}
                    value={intervalStep}
                    onChange={(e) => setIntervalStep(Number(e.target.value) || 5)}
                    className="w-16 rounded-lg border border-gray-300 px-2 py-1.5 text-center text-xs font-bold text-gray-900"
                  />
                  <span className="text-xs text-gray-600">pages</span>
                  <button
                    type="button"
                    onClick={handleGenerateEveryN}
                    className="ml-auto rounded-lg border border-gray-300 bg-gray-50 px-2.5 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-100"
                  >
                    Generate
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSavePdf()}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Writing Bookmarks &amp; TOC...
                  </>
                ) : (
                  <>
                    <BookMarked className="size-4" />
                    Build Bookmarked PDF
                  </>
                )}
              </button>

              {bookmarks.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleCopyMarkdownToc()}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
                >
                  {copiedMd ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  {copiedMd ? "Copied Markdown TOC!" : "Copy Outline as Markdown"}
                </button>
              )}
            </div>

            {outUrl && (
              <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 shadow-sm">
                <p className="text-sm font-extrabold text-emerald-900">
                  Bookmarked PDF Ready!
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  {bookmarks.length} clickable bookmark(s) embedded
                  {insertTocPage ? " + Clickable TOC Page 1" : ""} · {formatBytes(outSize)}
                </p>
                <a
                  href={outUrl}
                  download={outFilename}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-800"
                >
                  <Download className="size-4" />
                  Download Bookmarked PDF
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
