"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, FileDiff, ShieldCheck, X } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { closePdfJsDocument, extractPdfPageText, loadPdfJsDocument, renderPdfPageToCanvas } from "@/lib/pdf-render";
import { downloadBlob, formatBytes } from "@/lib/pdf-utils";
import type { PDFDocumentProxy } from "pdfjs-dist";

type ViewMode = "overlay" | "side-by-side" | "text";

function computeVisualDiff(a: HTMLCanvasElement, b: HTMLCanvasElement, threshold = 24) {
    const w = Math.max(a.width, b.width);
    const h = Math.max(a.height, b.height);
    const ca = document.createElement("canvas");
    ca.width = w; ca.height = h;
    const ctxA = ca.getContext("2d", { willReadFrequently: true })!;
    ctxA.fillStyle = "#ffffff"; ctxA.fillRect(0, 0, w, h); ctxA.drawImage(a, 0, 0);

    const cb = document.createElement("canvas");
    cb.width = w; cb.height = h;
    const ctxB = cb.getContext("2d", { willReadFrequently: true })!;
    ctxB.fillStyle = "#ffffff"; ctxB.fillRect(0, 0, w, h); ctxB.drawImage(b, 0, 0);

    const da = ctxA.getImageData(0, 0, w, h).data;
    const db = ctxB.getImageData(0, 0, w, h).data;

    const out = document.createElement("canvas");
    out.width = w; out.height = h;
    const ctxOut = out.getContext("2d")!;
    const outImg = ctxOut.createImageData(w, h);
    const od = outImg.data;
    let diffPixels = 0;

    for (let i = 0; i < da.length; i += 4) {
        const dr = Math.abs(da[i] - db[i]);
        const dg = Math.abs(da[i + 1] - db[i + 1]);
        const dbDiff = Math.abs(da[i + 2] - db[i + 2]);
        if (dr + dg + dbDiff > threshold * 3) {
            diffPixels += 1;
            // Highlight difference in crisp crimson red
            od[i] = 220;
            od[i + 1] = 38;
            od[i + 2] = 38;
            od[i + 3] = 255;
        } else {
            // Faded grayscale context from B
            const g = Math.round(0.299 * db[i] + 0.587 * db[i + 1] + 0.114 * db[i + 2]);
            const faded = Math.round(255 - (255 - g) * 0.35);
            od[i] = faded;
            od[i + 1] = faded;
            od[i + 2] = faded;
            od[i + 3] = 255;
        }
    }

    ctxOut.putImageData(outImg, 0, 0);
    const pct = ((diffPixels / (w * h)) * 100);
    return { canvas: out, diffPixels, pct };
}

function diffSentences(textA: string, textB: string): { type: "same" | "added" | "removed"; text: string }[] {
    const wordsA = textA.split(/\s+/).filter(Boolean);
    const wordsB = textB.split(/\s+/).filter(Boolean);
    const setA = new Set(wordsA);
    const setB = new Set(wordsB);
    const out: { type: "same" | "added" | "removed"; text: string }[] = [];

    // Lightweight chunk diff suitable for large PDFs without O(n^2) memory spikes
    let i = 0;
    let j = 0;
    while (i < wordsA.length || j < wordsB.length) {
        if (i < wordsA.length && j < wordsB.length && wordsA[i] === wordsB[j]) {
            out.push({ type: "same", text: wordsA[i] });
            i++; j++;
        } else if (i < wordsA.length && (!setB.has(wordsA[i]) || j >= wordsB.length)) {
            out.push({ type: "removed", text: wordsA[i] });
            i++;
        } else if (j < wordsB.length && (!setA.has(wordsB[j]) || i >= wordsA.length)) {
            out.push({ type: "added", text: wordsB[j] });
            j++;
        } else {
            out.push({ type: "removed", text: wordsA[i] });
            out.push({ type: "added", text: wordsB[j] });
            i++; j++;
        }
    }
    return out;
}

export default function ComparePdfClient() {
    const [fileA, setFileA] = useState<File | null>(null);
    const [fileB, setFileB] = useState<File | null>(null);
    const [pagesA, setPagesA] = useState(0);
    const [pagesB, setPagesB] = useState(0);
    const [page, setPage] = useState(1);
    const [mode, setMode] = useState<ViewMode>("overlay");
    const [sensitivity, setSensitivity] = useState(24);
    const [diffPct, setDiffPct] = useState<number | null>(null);
    const [textDiff, setTextDiff] = useState<{ type: "same" | "added" | "removed"; text: string }[]>([]);
    const [error, setError] = useState("");
    const [rendering, setRendering] = useState(false);

    const docARef = useRef<PDFDocumentProxy | null>(null);
    const docBRef = useRef<PDFDocumentProxy | null>(null);
    const diffCanvasRef = useRef<HTMLCanvasElement>(null);
    const leftCanvasRef = useRef<HTMLCanvasElement>(null);
    const rightCanvasRef = useRef<HTMLCanvasElement>(null);

    const maxPages = Math.max(pagesA, pagesB);

    useEffect(() => () => {
        void closePdfJsDocument(docARef.current);
        void closePdfJsDocument(docBRef.current);
    }, []);

    async function loadSide(side: "A" | "B", files: File[]) {
        const picked = files[0];
        if (!picked) return;
        if (picked.type !== "application/pdf" && !/\.pdf$/i.test(picked.name)) {
            setError("Choose a valid PDF file (.pdf).");
            return;
        }
        setError("");
        try {
            const doc = await loadPdfJsDocument(await picked.arrayBuffer());
            if (side === "A") {
                await closePdfJsDocument(docARef.current);
                docARef.current = doc;
                setFileA(picked);
                setPagesA(doc.numPages);
            } else {
                await closePdfJsDocument(docBRef.current);
                docBRef.current = doc;
                setFileB(picked);
                setPagesB(doc.numPages);
            }
            setPage(1);
        } catch {
            setError(`Could not open PDF ${side}. It may be damaged or password-protected.`);
        }
    }

    useEffect(() => {
        const docA = docARef.current;
        const docB = docBRef.current;
        if (!docA || !docB) return;
        let active = true;
        setRendering(true);

        (async () => {
            try {
                const blank = () => {
                    const c = document.createElement("canvas");
                    c.width = 600; c.height = 800;
                    const ctx = c.getContext("2d")!;
                    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height);
                    return c;
                };
                const canvasA = page <= docA.numPages ? await renderPdfPageToCanvas(docA, page, 1.25) : blank();
                const canvasB = page <= docB.numPages ? await renderPdfPageToCanvas(docB, page, 1.25) : blank();
                if (!active) return;

                const visual = computeVisualDiff(canvasA, canvasB, sensitivity);
                setDiffPct(visual.pct);

                if (diffCanvasRef.current) {
                    diffCanvasRef.current.width = visual.canvas.width;
                    diffCanvasRef.current.height = visual.canvas.height;
                    diffCanvasRef.current.getContext("2d")?.drawImage(visual.canvas, 0, 0);
                }
                if (leftCanvasRef.current) {
                    leftCanvasRef.current.width = canvasA.width;
                    leftCanvasRef.current.height = canvasA.height;
                    leftCanvasRef.current.getContext("2d")?.drawImage(canvasA, 0, 0);
                }
                if (rightCanvasRef.current) {
                    rightCanvasRef.current.width = canvasB.width;
                    rightCanvasRef.current.height = canvasB.height;
                    rightCanvasRef.current.getContext("2d")?.drawImage(canvasB, 0, 0);
                }

                const txtA = page <= docA.numPages ? await extractPdfPageText(docA, page) : "";
                const txtB = page <= docB.numPages ? await extractPdfPageText(docB, page) : "";
                if (active) setTextDiff(diffSentences(txtA, txtB));
            } catch {
                if (active) setError("Could not compare this page.");
            } finally {
                if (active) setRendering(false);
            }
        })();

        return () => { active = false; };
    }, [fileA, fileB, page, sensitivity, mode]);

    function downloadDiffPng() {
        const c = diffCanvasRef.current;
        if (!c) return;
        c.toBlob((blob) => {
            if (blob) downloadBlob(blob, `pdf-diff-page-${page}.png`);
        }, "image/png");
    }

    return (
        <section aria-label="PDF Compare tool" className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-2 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-900">1. Original PDF (Version A)</h2>
                        {fileA && (
                            <button type="button" onClick={() => { void closePdfJsDocument(docARef.current); docARef.current = null; setFileA(null); setPagesA(0); }} className="text-xs font-semibold text-red-700 hover:underline">
                                <X size={13} className="inline" /> Remove
                            </button>
                        )}
                    </div>
                    {!fileA ? (
                        <FileDropzone onFiles={(f) => void loadSide("A", f)} multiple={false} compact label="Select Original PDF (A)" />
                    ) : (
                        <p className="truncate text-sm font-semibold text-slate-800">{fileA.name} <span className="font-normal text-slate-500">({pagesA} pages · {formatBytes(fileA.size)})</span></p>
                    )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-2 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-900">2. Modified PDF (Version B)</h2>
                        {fileB && (
                            <button type="button" onClick={() => { void closePdfJsDocument(docBRef.current); docBRef.current = null; setFileB(null); setPagesB(0); }} className="text-xs font-semibold text-red-700 hover:underline">
                                <X size={13} className="inline" /> Remove
                            </button>
                        )}
                    </div>
                    {!fileB ? (
                        <FileDropzone onFiles={(f) => void loadSide("B", f)} multiple={false} compact label="Select Modified PDF (B)" />
                    ) : (
                        <p className="truncate text-sm font-semibold text-slate-800">{fileB.name} <span className="font-normal text-slate-500">({pagesB} pages · {formatBytes(fileB.size)})</span></p>
                    )}
                </div>
            </div>

            {fileA && fileB && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                        <div className="flex flex-wrap gap-1.5">
                            {(
                                [
                                    ["overlay", "Visual Diff Overlay"],
                                    ["side-by-side", "Side by Side"],
                                    ["text", "Text Diff"],
                                ] as const
                            ).map(([id, label]) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setMode(id)}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                        mode === id ? "bg-red-700 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40" aria-label="Previous page">
                                <ChevronLeft size={16} />
                            </button>
                            <span className="text-xs font-bold text-slate-800">Page {page} / {maxPages}</span>
                            <button type="button" disabled={page >= maxPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40" aria-label="Next page">
                                <ChevronRight size={16} />
                            </button>

                            {diffPct !== null && (
                                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${diffPct < 0.05 ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-red-50 text-red-800 border border-red-200"}`}>
                                    {diffPct < 0.05 ? "Visually identical" : `${diffPct.toFixed(2)}% pixels changed`}
                                </span>
                            )}

                            {mode === "overlay" && (
                                <button type="button" onClick={downloadDiffPng} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold hover:border-red-500">
                                    <Download size={14} /> Save Diff PNG
                                </button>
                            )}
                        </div>
                    </div>

                    {mode === "overlay" && (
                        <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-100 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                                <span><strong className="text-red-700">Red highlights</strong> mark visual changes between Version A and Version B.</span>
                                <label className="flex items-center gap-2 font-semibold">
                                    Tolerance: {sensitivity}
                                    <input type="range" min={5} max={80} value={sensitivity} onChange={(e) => setSensitivity(Number(e.target.value))} className="accent-red-700" />
                                </label>
                            </div>
                            <div className="grid place-items-center">
                                <canvas ref={diffCanvasRef} className="max-h-[650px] w-auto max-w-full rounded-lg border border-slate-300 bg-white shadow" />
                            </div>
                        </div>
                    )}

                    {mode === "side-by-side" && (
                        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-100 p-4 md:grid-cols-2">
                            <div className="space-y-1.5 text-center">
                                <p className="text-xs font-bold text-slate-700">Original (A) — Page {page}</p>
                                <canvas ref={leftCanvasRef} className="mx-auto max-h-[600px] w-auto max-w-full rounded border border-slate-300 bg-white shadow-xs" />
                            </div>
                            <div className="space-y-1.5 text-center">
                                <p className="text-xs font-bold text-slate-700">Modified (B) — Page {page}</p>
                                <canvas ref={rightCanvasRef} className="mx-auto max-h-[600px] w-auto max-w-full rounded border border-slate-300 bg-white shadow-xs" />
                            </div>
                        </div>
                    )}

                    {mode === "text" && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-5">
                            <div className="mb-3 flex flex-wrap items-center gap-3 text-xs font-semibold">
                                <span className="inline-flex items-center gap-1 text-slate-800"><FileDiff size={15} /> Text Changes on Page {page}:</span>
                                <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-900">+ Added in B</span>
                                <span className="rounded bg-red-100 px-2 py-0.5 text-red-900 line-through">- Removed from A</span>
                            </div>
                            <div className="max-h-[480px] overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7">
                                {textDiff.length === 0 ? (
                                    <p className="text-slate-500">No selectable text found on this page (it may be a scanned image — use Visual Diff Overlay).</p>
                                ) : (
                                    textDiff.map((chunk, i) => (
                                        <span
                                            key={i}
                                            className={
                                                chunk.type === "added"
                                                    ? "mx-0.5 rounded bg-emerald-200/80 px-1 font-semibold text-emerald-950"
                                                    : chunk.type === "removed"
                                                    ? "mx-0.5 rounded bg-red-200/80 px-1 text-red-950 line-through"
                                                    : "text-slate-800"
                                            }
                                        >
                                            {chunk.text}{" "}
                                        </span>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {rendering && <p className="text-center text-xs text-slate-500">Comparing page {page}…</p>}
                </div>
            )}

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
            <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={15} className="text-emerald-700" /> Both PDFs are compared locally in your browser. Zero server upload.
            </p>
        </section>
    );
}
