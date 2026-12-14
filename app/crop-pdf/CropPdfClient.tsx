"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Crop, Download, ShieldCheck, Wand2, X } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { closePdfJsDocument, loadPdfJsDocument, renderPdfPageToCanvas } from "@/lib/pdf-render";
import { bytesToBlob, downloadBlob, formatBytes } from "@/lib/pdf-utils";
import type { PDFDocumentProxy } from "pdfjs-dist";

type Scope = "all" | "current" | "odd" | "even";

function detectWhitespaceMargins(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { top: 0, right: 0, bottom: 0, left: 0 };
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;

    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;

    for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
            const idx = (y * width + x) * 4;
            if (data[idx] < 245 || data[idx + 1] < 245 || data[idx + 2] < 245) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }

    if (maxX <= minX || maxY <= minY) return { top: 0, right: 0, bottom: 0, left: 0 };

    const padX = Math.round(width * 0.015);
    const padY = Math.round(height * 0.015);
    const left = Math.max(0, Math.floor(((minX - padX) / width) * 100));
    const right = Math.max(0, Math.floor(((width - maxX - padX) / width) * 100));
    const top = Math.max(0, Math.floor(((minY - padY) / height) * 100));
    const bottom = Math.max(0, Math.floor(((height - maxY - padY) / height) * 100));

    return {
        top: Math.min(40, top),
        right: Math.min(40, right),
        bottom: Math.min(40, bottom),
        left: Math.min(40, left),
    };
}

export default function CropPdfClient() {
    const [file, setFile] = useState<File | null>(null);
    const [pageCount, setPageCount] = useState(0);
    const [page, setPage] = useState(1);
    const [top, setTop] = useState(5);
    const [bottom, setBottom] = useState(5);
    const [left, setLeft] = useState(5);
    const [right, setRight] = useState(5);
    const [scope, setScope] = useState<Scope>("all");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const docRef = useRef<PDFDocumentProxy | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => () => { void closePdfJsDocument(docRef.current); }, []);

    useEffect(() => {
        const doc = docRef.current;
        const target = canvasRef.current;
        if (!doc || !target || !pageCount) return;
        let active = true;
        renderPdfPageToCanvas(doc, page, 1.25)
            .then((rendered) => {
                if (!active) return;
                target.width = rendered.width;
                target.height = rendered.height;
                target.getContext("2d")?.drawImage(rendered, 0, 0);
            })
            .catch(() => { if (active) setError("Could not render page preview."); });
        return () => { active = false; };
    }, [file, page, pageCount]);

    async function handleFiles(files: File[]) {
        const picked = files[0];
        if (!picked) return;
        if (picked.type !== "application/pdf" && !/\.pdf$/i.test(picked.name)) {
            setError("Choose a valid PDF file (.pdf).");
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
            setPage(1);
        } catch {
            setError("Could not open this PDF. It may be damaged or password-protected.");
        }
    }

    function autoTrim() {
        const c = canvasRef.current;
        if (!c) return;
        const m = detectWhitespaceMargins(c);
        setTop(m.top);
        setRight(m.right);
        setBottom(m.bottom);
        setLeft(m.left);
        setNotice(`Auto-detected whitespace margins: Top ${m.top}%, Right ${m.right}%, Bottom ${m.bottom}%, Left ${m.left}%.`);
    }

    async function handleCropDownload() {
        if (!file || busy) return;
        if (left + right >= 90 || top + bottom >= 90) {
            setError("Crop margins are too large — leave at least 10% of the page visible.");
            return;
        }
        setBusy(true);
        setError("");
        setNotice("");
        try {
            const { PDFDocument } = await import("pdf-lib");
            const pdf = await PDFDocument.load(await file.arrayBuffer());
            const pages = pdf.getPages();
            let croppedCount = 0;

            pages.forEach((pg, idx) => {
                const oneBased = idx + 1;
                const apply =
                    scope === "all" ||
                    (scope === "current" && oneBased === page) ||
                    (scope === "odd" && oneBased % 2 === 1) ||
                    (scope === "even" && oneBased % 2 === 0);
                if (!apply) return;

                const box = pg.getCropBox();
                const cropL = (box.width * left) / 100;
                const cropR = (box.width * right) / 100;
                const cropT = (box.height * top) / 100;
                const cropB = (box.height * bottom) / 100;

                const newX = box.x + cropL;
                const newY = box.y + cropB;
                const newW = Math.max(10, box.width - cropL - cropR);
                const newH = Math.max(10, box.height - cropT - cropB);

                pg.setCropBox(newX, newY, newW, newH);
                pg.setMediaBox(newX, newY, newW, newH);
                croppedCount += 1;
            });

            const bytes = await pdf.save();
            const base = file.name.replace(/\.pdf$/i, "");
            downloadBlob(bytesToBlob(bytes), `${base}-cropped.pdf`);
            setNotice(`Cropped ${croppedCount} page${croppedCount === 1 ? "" : "s"} losslessly (${formatBytes(bytes.byteLength)}).`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not crop this PDF.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section aria-label="Crop PDF tool" className="space-y-5">
            {!file ? (
                <FileDropzone
                    onFiles={handleFiles}
                    multiple={false}
                    label="Click or drop a PDF to crop margins or auto-trim whitespace"
                    hint="Lossless vector crop — text stays 100% selectable and razor-sharp"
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

                    <div className="grid gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
                        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
                            <button
                                type="button"
                                onClick={autoTrim}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm font-bold text-amber-950 hover:bg-amber-100"
                            >
                                <Wand2 size={16} /> Auto-Trim Whitespace
                            </button>

                            {(
                                [
                                    ["Top margin", top, setTop],
                                    ["Bottom margin", bottom, setBottom],
                                    ["Left margin", left, setLeft],
                                    ["Right margin", right, setRight],
                                ] as const
                            ).map(([label, val, setter]) => (
                                <label key={label} className="block text-xs font-bold text-slate-700">
                                    {label}: <span className="text-red-700">{val}%</span>
                                    <input
                                        type="range"
                                        min={0}
                                        max={40}
                                        value={val}
                                        onChange={(e) => setter(Number(e.target.value))}
                                        className="mt-1 block w-full accent-red-700"
                                    />
                                </label>
                            ))}

                            <label className="block text-xs font-bold text-slate-700">
                                Apply crop to
                                <select
                                    value={scope}
                                    onChange={(e) => setScope(e.target.value as Scope)}
                                    className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900"
                                >
                                    <option value="all">All pages ({pageCount})</option>
                                    <option value="current">Current page only (Page {page})</option>
                                    <option value="odd">Odd pages (1, 3, 5…)</option>
                                    <option value="even">Even pages (2, 4, 6…)</option>
                                </select>
                            </label>

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => { setTop(0); setBottom(0); setLeft(0); setRight(0); }}
                                    className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Reset
                                </button>
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleCropDownload()}
                                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-40"
                                >
                                    <Crop size={16} /> {busy ? "Cropping…" : "Crop & Download"}
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
                                <div className="flex items-center gap-2">
                                    <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40" aria-label="Previous page">
                                        <ChevronLeft size={16} />
                                    </button>
                                    <span className="text-xs font-bold text-slate-800">Page {page} / {pageCount}</span>
                                    <button type="button" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-300 p-1.5 disabled:opacity-40" aria-label="Next page">
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                                <span className="text-xs text-slate-600">Red area will be trimmed off</span>
                            </div>
                            <div className="grid flex-1 place-items-center p-4">
                                <div className="relative inline-block shadow-md">
                                    <canvas ref={canvasRef} className="block max-h-[580px] w-auto max-w-full bg-white" />
                                    {/* Crop Masks */}
                                    <div style={{ height: `${top}%` }} className="pointer-events-none absolute inset-x-0 top-0 bg-red-600/25 border-b-2 border-dashed border-red-600" />
                                    <div style={{ height: `${bottom}%` }} className="pointer-events-none absolute inset-x-0 bottom-0 bg-red-600/25 border-t-2 border-dashed border-red-600" />
                                    <div style={{ top: `${top}%`, bottom: `${bottom}%`, width: `${left}%` }} className="pointer-events-none absolute left-0 bg-red-600/25 border-r-2 border-dashed border-red-600" />
                                    <div style={{ top: `${top}%`, bottom: `${bottom}%`, width: `${right}%` }} className="pointer-events-none absolute right-0 bg-red-600/25 border-l-2 border-dashed border-red-600" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
            {notice && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900"><Download size={16} /> {notice}</p>}
            <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={15} className="text-emerald-700" /> Lossless vector crop runs locally in your browser.
            </p>
        </section>
    );
}
