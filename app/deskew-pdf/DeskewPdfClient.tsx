"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Compass,
  Download,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sliders,
  UploadCloud,
} from "lucide-react";
import { closePdfJsDocument, loadPdfJsDocument, renderPdfPageToCanvas } from "@/lib/pdf-render";
import {
  deskewPdfBuffer,
  detectCanvasSkewAngle,
  renderStraightenedCanvas,
} from "@/lib/pdf-deskew-engine";
import { formatBytes } from "@/lib/pdf-utils";

export default function DeskewPdfClient() {
  const [fileName, setFileName] = useState("");
  const [fileBuffer, setFileBuffer] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const [beforePreview, setBeforePreview] = useState<string | null>(null);
  const [afterPreview, setAfterPreview] = useState<string | null>(null);
  const [detectedAngle, setDetectedAngle] = useState<number>(0);

  const [autoMode, setAutoMode] = useState(true);
  const [manualAngle, setManualAngle] = useState(0);
  const [enhanceContrast, setEnhanceContrast] = useState(true);
  const [trimDarkBorders, setTrimDarkBorders] = useState(true);
  const [dpiScale, setDpiScale] = useState(1.8);

  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [outUrl, setOutUrl] = useState<string | null>(null);
  const [outSize, setOutSize] = useState(0);
  const [anglesReport, setAnglesReport] = useState<number[]>([]);

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [outUrl]);

  const buildPage1Preview = useCallback(
    async (buf: ArrayBuffer, angleOverride: number | null, contrast: boolean, trim: boolean) => {
      const doc = await loadPdfJsDocument(buf.slice(0));
      try {
        setPageCount(doc.numPages);
        const rawCanvas = await renderPdfPageToCanvas(doc, 1, 1.25);
        setBeforePreview(rawCanvas.toDataURL("image/jpeg", 0.85));

        const angle = angleOverride !== null ? angleOverride : detectCanvasSkewAngle(rawCanvas);
        if (angleOverride === null) {
          setDetectedAngle(angle);
          setManualAngle(angle);
        }
        const fixed = renderStraightenedCanvas(rawCanvas, angle, contrast, trim);
        setAfterPreview(fixed.toDataURL("image/jpeg", 0.88));
      } finally {
        await closePdfJsDocument(doc);
      }
    },
    []
  );

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        setError("Please select a valid PDF file.");
        return;
      }
      setBusy(true);
      setError(null);
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setFileName(file.name);

      try {
        const buf = await file.arrayBuffer();
        setFileBuffer(buf);
        await buildPage1Preview(buf, autoMode ? null : manualAngle, enhanceContrast, trimDarkBorders);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load this PDF file.");
      } finally {
        setBusy(false);
      }
    },
    [autoMode, buildPage1Preview, enhanceContrast, manualAngle, trimDarkBorders]
  );

  const refreshPreview = useCallback(
    (nextAuto: boolean, nextAngle: number, nextContrast: boolean, nextTrim: boolean) => {
      if (!fileBuffer) return;
      void buildPage1Preview(fileBuffer, nextAuto ? null : nextAngle, nextContrast, nextTrim);
    },
    [buildPage1Preview, fileBuffer]
  );

  const handleDeskewAll = async () => {
    if (!fileBuffer) return;
    setProcessing(true);
    setProgressPct(5);
    setError(null);
    try {
      const { pdfBytes, detectedAngles } = await deskewPdfBuffer(
        fileBuffer.slice(0),
        {
          dpiScale,
          enhanceContrast,
          trimDarkBorders,
          manualOverrideDeg: autoMode ? null : manualAngle,
        },
        (pct) => setProgressPct(pct)
      );
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setOutSize(blob.size);
      setAnglesReport(detectedAngles);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deskew failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-950">
        <ShieldCheck className="size-4 shrink-0 text-red-700" />
        <span>
          100% Local Auto-Deskew Engine: Straighten crooked scanned PDFs privately in your browser — zero server uploads.
        </span>
      </div>

      {/* Native <label> Upload Drop Zone */}
      <label
        htmlFor="deskew-pdf-file-input"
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
            ? "border-red-500 bg-red-50"
            : "border-gray-300 bg-gray-50/70 hover:border-red-400 hover:bg-red-50/40"
        }`}
      >
        <input
          id="deskew-pdf-file-input"
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
        <div className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-red-100 text-red-700">
          <UploadCloud className="size-6" />
        </div>
        <p className="text-base font-bold text-gray-900">
          {fileName
            ? `Loaded: ${fileName} (${pageCount} pages) — Click or drop another PDF`
            : "Click or Drop a Crooked / Tilted Scanned PDF"}
        </p>
        <p className="mt-1 text-xs text-gray-600 sm:text-sm">
          Automatically detects tilt angle (-12° to +12°) on every page, straightens to 0.0°, and cleans dark scan edges
        </p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-xs font-extrabold text-white shadow-sm">
          <UploadCloud className="size-4" />
          Choose Scanned PDF
        </span>
      </label>

      {busy && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-6 text-sm font-bold text-red-900">
          <Loader2 className="size-5 animate-spin text-red-700" />
          Analyzing scan tilt angle on Page 1...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {error}
        </div>
      )}

      {fileBuffer && !busy && (
        <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          {/* Before / After Page 1 Preview */}
          <div className="grid gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-gray-500">
                Before (Original Scan)
              </p>
              {beforePreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={beforePreview}
                  alt="Original crooked PDF page"
                  className="w-full rounded-xl border border-gray-200 bg-gray-100"
                />
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                After ({autoMode ? `Auto ${detectedAngle}°` : `Manual ${manualAngle}°`})
              </p>
              {afterPreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={afterPreview}
                  alt="Straightened PDF page preview"
                  className="w-full rounded-xl border-2 border-emerald-300 bg-gray-100"
                />
              )}
            </div>
          </div>

          {/* Deskew Controls */}
          <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Sliders className="size-4 text-red-700" />
              Deskew &amp; Scan Cleanup
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAutoMode(true);
                  refreshPreview(true, detectedAngle, enhanceContrast, trimDarkBorders);
                }}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  autoMode
                    ? "border-red-700 bg-red-700 text-white"
                    : "border-gray-200 bg-gray-50 text-gray-700"
                }`}
              >
                Auto-Detect Per Page
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoMode(false);
                  refreshPreview(false, manualAngle, enhanceContrast, trimDarkBorders);
                }}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  !autoMode
                    ? "border-red-700 bg-red-700 text-white"
                    : "border-gray-200 bg-gray-50 text-gray-700"
                }`}
              >
                Manual Angle
              </button>
            </div>

            {!autoMode && (
              <label className="block text-xs font-semibold text-gray-700">
                <span className="flex items-center justify-between">
                  <span>Fine-Tune Angle</span>
                  <span className="font-mono font-bold text-red-700">{manualAngle.toFixed(1)}°</span>
                </span>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={0.1}
                  value={manualAngle}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setManualAngle(v);
                    refreshPreview(false, v, enhanceContrast, trimDarkBorders);
                  }}
                  className="mt-1 w-full accent-red-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    setManualAngle(0);
                    refreshPreview(false, 0, enhanceContrast, trimDarkBorders);
                  }}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 hover:text-red-700"
                >
                  <RotateCcw className="size-3" /> Reset 0.0°
                </button>
              </label>
            )}

            <div className="space-y-2 text-xs font-semibold text-gray-800">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={enhanceContrast}
                  onChange={(e) => {
                    const v = e.target.checked;
                    setEnhanceContrast(v);
                    refreshPreview(autoMode, manualAngle, v, trimDarkBorders);
                  }}
                  className="size-4 accent-red-700"
                />
                Boost scan crispness &amp; contrast
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={trimDarkBorders}
                  onChange={(e) => {
                    const v = e.target.checked;
                    setTrimDarkBorders(v);
                    refreshPreview(autoMode, manualAngle, enhanceContrast, v);
                  }}
                  className="size-4 accent-red-700"
                />
                Clean dark outer scanner borders
              </label>
            </div>

            <label className="block text-xs font-semibold text-gray-700">
              Output Quality (DPI)
              <select
                value={dpiScale}
                onChange={(e) => setDpiScale(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-900"
              >
                <option value={1.5}>Standard (110 DPI · Fast)</option>
                <option value={1.8}>Balanced HD (130 DPI · Recommended)</option>
                <option value={2.4}>High Print Quality (175 DPI)</option>
              </select>
            </label>

            <button
              type="button"
              disabled={processing}
              onClick={() => void handleDeskewAll()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-red-800 disabled:opacity-50"
            >
              {processing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Straightening {pageCount} Page(s) ({progressPct}%)...
                </>
              ) : (
                <>
                  <Compass className="size-4" />
                  Auto-Deskew All {pageCount} Page(s)
                </>
              )}
            </button>

            {outUrl && (
              <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4">
                <p className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-900">
                  <CheckCircle2 className="size-4 text-emerald-700" />
                  Straightened PDF Ready!
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  {anglesReport.length} page(s) deskewed · {formatBytes(outSize)}
                </p>
                <a
                  href={outUrl}
                  download={`${fileName.replace(/\.pdf$/i, "") || "scan"}-straightened.pdf`}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-800 sm:text-sm"
                >
                  <Download className="size-4" />
                  Download Straightened PDF
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
