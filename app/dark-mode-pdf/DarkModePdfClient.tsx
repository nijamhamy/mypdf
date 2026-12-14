"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Eye, Moon, ShieldCheck, Sparkles, X } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { closePdfJsDocument, loadPdfJsDocument, renderPdfPageToCanvas } from "@/lib/pdf-render";
import { bytesToBlob, downloadBlob, formatBytes, parsePageRange } from "@/lib/pdf-utils";
import type { PDFDocumentProxy } from "pdfjs-dist";

type DarkTheme = "oled" | "charcoal" | "midnight" | "warm-dark" | "sepia";

const THEMES: Record<
    DarkTheme,
    { label: string; desc: string; bg: [number, number, number]; fg: [number, number, number]; swatch: string }
> = {
    oled: { label: "OLED Pure Black", desc: "True #000000 background for AMOLED screens", bg: [0, 0, 0], fg: [236, 240, 244], swatch: "#000000" },
    charcoal: { label: "Soft Charcoal", desc: "Gentle dark gray (#18181b) for long reading", bg: [24, 24, 27], fg: [228, 228, 231], swatch: "#18181b" },
    midnight: { label: "Midnight Blue", desc: "Deep navy (#0f172a) with crisp light text", bg: [15, 23, 42], fg: [226, 232, 240], swatch: "#0f172a" },
    "warm-dark": { label: "Amber Night", desc: "Low blue-light warm dark mode for late study", bg: [28, 22, 18], fg: [245, 228, 200], swatch: "#1c1612" },
    sepia: { label: "Warm Sepia Paper", desc: "Kindle-style soft cream paper to reduce glare", bg: [244, 236, 216], fg: [48, 38, 28], swatch: "#f4ecd8" },
};

function applyThemeToCanvas(
    src: HTMLCanvasElement,
    theme: DarkTheme,
    contrastBoost: number,
    preservePhotos: boolean
): HTMLCanvasElement {
    const out = document.createElement("canvas");
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext("2d", { willReadFrequently: true });
    if (!ctx) return src;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, out.width, out.height);
    const d = img.data;
    const { bg, fg } = THEMES[theme];
    const isSepia = theme === "sepia";
    const factor = 1 + contrastBoost / 100;

    for (let i = 0; i < d.length; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];

        // Estimate saturation so colorful photos/diagrams can be preserved when enabled
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const sat = max === 0 ? 0 : (max - min) / max;

        if (preservePhotos && sat > 0.28 && max > 40) {
            if (!isSepia) {
                d[i] = Math.round(r * 0.88);
                d[i + 1] = Math.round(g * 0.88);
                d[i + 2] = Math.round(b * 0.88);
            }
            continue;
        }

        // Luminance 0..1 (1 = white paper, 0 = black ink)
        let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        lum = Math.max(0, Math.min(1, (lum - 0.5) * factor + 0.5));

        // Map white paper (lum=1) -> bg, black ink (lum=0) -> fg
        d[i] = Math.round(fg[0] + (bg[0] - fg[0]) * lum);
        d[i + 1] = Math.round(fg[1] + (bg[1] - fg[1]) * lum);
        d[i + 2] = Math.round(fg[2] + (bg[2] - fg[2]) * lum);
    }

    ctx.putImageData(img, 0, 0);
    return out;
}

export default function DarkModePdfClient() {
    const [file, setFile] = useState<File | null>(null);
    const [pageCount, setPageCount] = useState(0);
    const [previewPage, setPreviewPage] = useState(1);
    const [theme, setTheme] = useState<DarkTheme>("charcoal");
    const [contrastBoost, setContrastBoost] = useState(12);
    const [preservePhotos, setPreservePhotos] = useState(true);
    const [dpi, setDpi] = useState<120 | 150 | 200>(150);
    const [range, setRange] = useState("");
    const [showOriginal, setShowOriginal] = useState(false);
    const [working, setWorking] = useState("");
    const [progress, setProgress] = useState(0);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const docRef = useRef<PDFDocumentProxy | null>(null);
    const rawPreviewRef = useRef<HTMLCanvasElement | null>(null);
    const displayCanvasRef = useRef<HTMLCanvasElement>(null);
    const cancelRef = useRef(false);

    useEffect(() => {
        return () => {
            void closePdfJsDocument(docRef.current);
        };
    }, []);

    const paintPreview = useCallback(() => {
        const raw = rawPreviewRef.current;
        const target = displayCanvasRef.current;
        if (!raw || !target) return;
        const rendered = showOriginal ? raw : applyThemeToCanvas(raw, theme, contrastBoost, preservePhotos);
        target.width = rendered.width;
        target.height = rendered.height;
        target.getContext("2d")?.drawImage(rendered, 0, 0);
    }, [theme, contrastBoost, preservePhotos, showOriginal]);

    // Render preview page whenever file or previewPage changes
    useEffect(() => {
        const doc = docRef.current;
        if (!doc || !pageCount) return;
        let active = true;
        renderPdfPageToCanvas(doc, previewPage, 1.1)
            .then((raw) => {
                if (!active) return;
                rawPreviewRef.current = raw;
                paintPreview();
            })
            .catch(() => {
                if (active) setError("Could not render page preview.");
            });
        return () => {
            active = false;
        };
    }, [file, previewPage, pageCount, paintPreview]);

    useEffect(() => {
        paintPreview();
    }, [paintPreview]);

    async function handleFiles(files: File[]) {
        const picked = files[0];
        if (!picked) return;
        if (picked.type !== "application/pdf" && !/\.pdf$/i.test(picked.name)) {
            setError("Please select a valid PDF file (.pdf).");
            return;
        }
        setError("");
        setNotice("");
        try {
            await closePdfJsDocument(docRef.current);
            const doc = await loadPdfJsDocument(await picked.arrayBuffer());
            docRef.current = doc;
            setFile(picked);
            setPageCount(doc.numPages);
            setPreviewPage(1);
            setRange("");
        } catch {
            setError("This PDF could not be opened. It may be damaged or password-protected.");
        }
    }

    async function handleConvert() {
        const doc = docRef.current;
        if (!doc || !file || working) return;
        const indices = parsePageRange(range, pageCount);
        if (!indices || !indices.length) {
            setError(`Enter a valid page range from 1 to ${pageCount} (e.g. 1-5, 8) or leave blank for all pages.`);
            return;
        }
        cancelRef.current = false;
        setError("");
        setNotice("");
        setWorking(`Converting 1 of ${indices.length} pages…`);
        setProgress(0);
        try {
            const { PDFDocument } = await import("pdf-lib");
            const outPdf = await PDFDocument.create();
            const scale = dpi / 72;

            for (let i = 0; i < indices.length; i++) {
                if (cancelRef.current) {
                    setNotice("Conversion canceled.");
                    return;
                }
                const pageNum = indices[i] + 1;
                setWorking(`Converting page ${pageNum} (${i + 1} of ${indices.length})…`);
                const raw = await renderPdfPageToCanvas(doc, pageNum, scale);
                const themed = applyThemeToCanvas(raw, theme, contrastBoost, preservePhotos);
                const jpegBlob = await new Promise<Blob>((resolve, reject) =>
                    themed.toBlob((b) => (b ? resolve(b) : reject(new Error("Encode failed"))), "image/jpeg", 0.88)
                );
                const img = await outPdf.embedJpg(await jpegBlob.arrayBuffer());
                const ptW = (raw.width / scale);
                const ptH = (raw.height / scale);
                const page = outPdf.addPage([ptW, ptH]);
                page.drawImage(img, { x: 0, y: 0, width: ptW, height: ptH });
                setProgress((i + 1) / indices.length);
            }

            const bytes = await outPdf.save();
            const base = file.name.replace(/\.pdf$/i, "");
            downloadBlob(bytesToBlob(bytes), `${base}-${theme}.pdf`);
            setNotice(`Done! Downloaded ${base}-${theme}.pdf (${indices.length} pages, ${formatBytes(bytes.byteLength)}).`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Conversion failed. Try a lower DPI or smaller page range.");
        } finally {
            setWorking("");
            setProgress(0);
        }
    }

    return (
        <section aria-label="Dark Mode PDF Converter" className="space-y-5">
            {!file ? (
                <FileDropzone
                    onFiles={handleFiles}
                    multiple={false}
                    label="Click or drop a PDF to convert to Dark Mode"
                    hint="100% browser-based — your PDF never leaves your device"
                />
            ) : (
                <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{file.name}</p>
                            <p className="text-xs text-slate-600">{pageCount} pages · {formatBytes(file.size)}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                cancelRef.current = true;
                                void closePdfJsDocument(docRef.current);
                                docRef.current = null;
                                setFile(null);
                                setPageCount(0);
                                setNotice("");
                                setError("");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                            <X size={14} /> Change PDF
                        </button>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
                        {/* Left Controls */}
                        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
                            <div>
                                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                                    <Sparkles size={13} /> Reading Theme
                                </p>
                                <div className="space-y-1.5">
                                    {(Object.entries(THEMES) as [DarkTheme, (typeof THEMES)[DarkTheme]][]).map(([key, item]) => (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => {
                                                setTheme(key);
                                                setShowOriginal(false);
                                            }}
                                            className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                                                theme === key ? "border-red-600 bg-red-50 ring-1 ring-red-600" : "border-slate-200 hover:border-slate-300"
                                            }`}
                                        >
                                            <span
                                                className="size-7 shrink-0 rounded-lg border border-slate-300 shadow-xs"
                                                style={{ backgroundColor: item.swatch }}
                                            />
                                            <span className="min-w-0">
                                                <span className="block text-sm font-bold text-slate-900">{item.label}</span>
                                                <span className="block text-xs text-slate-600">{item.desc}</span>
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <label className="block text-sm font-semibold text-slate-800">
                                Text contrast boost: {contrastBoost}%
                                <input
                                    type="range"
                                    min={-15}
                                    max={40}
                                    value={contrastBoost}
                                    onChange={(e) => setContrastBoost(Number(e.target.value))}
                                    className="mt-1.5 block w-full accent-red-700"
                                />
                            </label>

                            <label className="flex items-start gap-2 text-sm font-semibold text-slate-800">
                                <input
                                    type="checkbox"
                                    className="mt-1 accent-red-700"
                                    checked={preservePhotos}
                                    onChange={(e) => setPreservePhotos(e.target.checked)}
                                />
                                <span>
                                    Smart-preserve color photos &amp; diagrams
                                    <span className="block text-xs font-normal text-slate-500">Keeps colorful illustrations natural instead of inverting them.</span>
                                </span>
                            </label>

                            <div className="grid grid-cols-2 gap-3">
                                <label className="text-xs font-semibold text-slate-700">
                                    Output DPI
                                    <select
                                        value={dpi}
                                        onChange={(e) => setDpi(Number(e.target.value) as 120 | 150 | 200)}
                                        className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                                    >
                                        <option value={120}>120 DPI (Fast)</option>
                                        <option value={150}>150 DPI (Balanced)</option>
                                        <option value={200}>200 DPI (Crisp)</option>
                                    </select>
                                </label>
                                <label className="text-xs font-semibold text-slate-700">
                                    Page range (opt)
                                    <input
                                        value={range}
                                        onChange={(e) => setRange(e.target.value)}
                                        placeholder="All (e.g. 1-10)"
                                        className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                                    />
                                </label>
                            </div>

                            <button
                                type="button"
                                disabled={!!working}
                                onClick={() => void handleConvert()}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-40"
                            >
                                <Moon size={17} /> Download Dark Mode PDF
                            </button>
                        </div>

                        {/* Right Live Preview */}
                        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={previewPage <= 1}
                                        onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                                        className="rounded-lg border border-slate-300 bg-white p-1.5 hover:bg-slate-50 disabled:opacity-40"
                                        aria-label="Previous page"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <span className="text-xs font-bold text-slate-800">
                                        Page {previewPage} of {pageCount}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={previewPage >= pageCount}
                                        onClick={() => setPreviewPage((p) => Math.min(pageCount, p + 1))}
                                        className="rounded-lg border border-slate-300 bg-white p-1.5 hover:bg-slate-50 disabled:opacity-40"
                                        aria-label="Next page"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowOriginal((s) => !s)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                        showOriginal ? "border-red-600 bg-red-50 text-red-800" : "border-slate-300 bg-white text-slate-800"
                                    }`}
                                >
                                    <Eye size={14} /> {showOriginal ? "Showing Original" : "Compare Original"}
                                </button>
                            </div>
                            <div className="grid flex-1 place-items-center p-4">
                                <canvas
                                    ref={displayCanvasRef}
                                    className="max-h-[580px] w-auto max-w-full rounded-lg border border-slate-300 shadow-md"
                                />
                            </div>
                        </div>
                    </div>

                    {working && (
                        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                            <div className="flex-1">
                                <p className="text-sm font-semibold text-blue-950">{working}</p>
                                <progress value={progress} max={1} className="mt-1.5 h-2 w-full accent-red-700" />
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    cancelRef.current = true;
                                }}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                            >
                                Cancel
                            </button>
                        </div>
                    )}
                </div>
            )}

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
            {notice && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900"><Download size={16} /> {notice}</p>}
            <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={15} className="text-emerald-700" /> Files stay 100% on your device. No server upload.
            </p>
        </section>
    );
}
