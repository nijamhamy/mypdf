"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Download, ShieldAlert, ShieldCheck, Trash2, Undo2, X } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { closePdfJsDocument, loadPdfJsDocument, renderPdfPageToCanvas } from "@/lib/pdf-render";
import { bytesToBlob, downloadBlob } from "@/lib/pdf-utils";
import type { PDFDocumentProxy } from "pdfjs-dist";

interface RedactBox {
    id: string;
    page: number; // 1-based
    x: number; // 0..1
    y: number; // 0..1
    w: number; // 0..1
    h: number; // 0..1
    color: string;
    label: string;
}

export default function RedactPdfClient() {
    const [file, setFile] = useState<File | null>(null);
    const [pageCount, setPageCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [boxes, setBoxes] = useState<RedactBox[]>([]);
    const [boxColor, setBoxColor] = useState("#000000");
    const [boxLabel, setBoxLabel] = useState("REDACTED");
    const [showLabel, setShowLabel] = useState(false);
    const [draftBox, setDraftBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
    const [working, setWorking] = useState("");
    const [progress, setProgress] = useState(0);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const docRef = useRef<PDFDocumentProxy | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const dragStartRef = useRef<{ x: number; y: number } | null>(null);

    useEffect(() => () => { void closePdfJsDocument(docRef.current); }, []);

    useEffect(() => {
        const doc = docRef.current;
        const target = canvasRef.current;
        if (!doc || !target || !pageCount) return;
        let active = true;
        renderPdfPageToCanvas(doc, currentPage, 1.35)
            .then((rendered) => {
                if (!active) return;
                target.width = rendered.width;
                target.height = rendered.height;
                target.getContext("2d")?.drawImage(rendered, 0, 0);
            })
            .catch(() => {
                if (active) setError("Could not render this PDF page.");
            });
        return () => { active = false; };
    }, [file, currentPage, pageCount]);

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
            setCurrentPage(1);
            setBoxes([]);
        } catch {
            setError("Could not open this PDF. It may be damaged or password-protected.");
        }
    }

    function getRelativePoint(e: PointerEvent<HTMLDivElement>) {
        const rect = stageRef.current?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return { x: 0, y: 0 };
        return {
            x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
            y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
        };
    }

    function onPointerDown(e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0 || working) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const pt = getRelativePoint(e);
        dragStartRef.current = pt;
        setDraftBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }

    function onPointerMove(e: PointerEvent<HTMLDivElement>) {
        if (!dragStartRef.current) return;
        const pt = getRelativePoint(e);
        const start = dragStartRef.current;
        setDraftBox({
            x: Math.min(start.x, pt.x),
            y: Math.min(start.y, pt.y),
            w: Math.abs(pt.x - start.x),
            h: Math.abs(pt.y - start.y),
        });
    }

    function onPointerUp() {
        if (draftBox && draftBox.w > 0.008 && draftBox.h > 0.008) {
            setBoxes((prev) => [
                ...prev,
                {
                    id: crypto.randomUUID(),
                    page: currentPage,
                    ...draftBox,
                    color: boxColor,
                    label: showLabel ? boxLabel.trim() : "",
                },
            ]);
            setNotice("");
        }
        dragStartRef.current = null;
        setDraftBox(null);
    }

    async function handleExportRedacted() {
        const doc = docRef.current;
        if (!doc || !file || !boxes.length || working) return;
        setError("");
        setNotice("");
        setWorking("Applying permanent redactions…");
        setProgress(0);
        try {
            const { PDFDocument } = await import("pdf-lib");
            const sourcePdf = await PDFDocument.load(await file.arrayBuffer());
            const outPdf = await PDFDocument.create();
            const redactedPages = new Set(boxes.map((b) => b.page));
            const scale = 200 / 72; // 200 DPI permanent rasterization on redacted pages

            for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
                setWorking(`Processing page ${pageNum} of ${pageCount}…`);
                if (!redactedPages.has(pageNum)) {
                    const [copied] = await outPdf.copyPages(sourcePdf, [pageNum - 1]);
                    outPdf.addPage(copied);
                } else {
                    // Permanently rasterize redacted page so underlying hidden text CANNOT be selected or recovered
                    const canvas = await renderPdfPageToCanvas(doc, pageNum, scale);
                    const ctx = canvas.getContext("2d");
                    if (ctx) {
                        for (const b of boxes.filter((item) => item.page === pageNum)) {
                            const rx = b.x * canvas.width;
                            const ry = b.y * canvas.height;
                            const rw = b.w * canvas.width;
                            const rh = b.h * canvas.height;
                            ctx.fillStyle = b.color;
                            ctx.fillRect(rx, ry, rw, rh);
                            if (b.label) {
                                ctx.fillStyle = "#ffffff";
                                const fontSize = Math.max(10, Math.min(rh * 0.55, rw / Math.max(4, b.label.length * 0.7)));
                                ctx.font = `700 ${Math.round(fontSize)}px sans-serif`;
                                ctx.textAlign = "center";
                                ctx.textBaseline = "middle";
                                ctx.fillText(b.label, rx + rw / 2, ry + rh / 2);
                            }
                        }
                    }
                    const pngBlob = await new Promise<Blob>((resolve, reject) =>
                        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG failed"))), "image/png")
                    );
                    const embedded = await outPdf.embedPng(await pngBlob.arrayBuffer());
                    const origSize = sourcePdf.getPage(pageNum - 1).getSize();
                    const newPage = outPdf.addPage([origSize.width, origSize.height]);
                    newPage.drawImage(embedded, { x: 0, y: 0, width: origSize.width, height: origSize.height });
                }
                setProgress(pageNum / pageCount);
            }

            const bytes = await outPdf.save();
            const base = file.name.replace(/\.pdf$/i, "");
            downloadBlob(bytesToBlob(bytes), `${base}-redacted.pdf`);
            setNotice(
                `Redacted PDF downloaded (${boxes.length} redaction${boxes.length === 1 ? "" : "s"} permanently burned into ${redactedPages.size} page${redactedPages.size === 1 ? "" : "s"}).`
            );
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not export redacted PDF.");
        } finally {
            setWorking("");
            setProgress(0);
        }
    }

    const pageBoxes = boxes.filter((b) => b.page === currentPage);

    return (
        <section aria-label="Redact PDF tool" className="space-y-5">
            {!file ? (
                <FileDropzone
                    onFiles={handleFiles}
                    multiple={false}
                    label="Click or drop a PDF to permanently redact sensitive information"
                    hint="100% offline in your browser — redacted text is permanently destroyed and cannot be copied"
                />
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{file.name}</p>
                            <p className="text-xs text-slate-600">
                                {pageCount} pages · {boxes.length} total redaction box{boxes.length === 1 ? "" : "es"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                void closePdfJsDocument(docRef.current);
                                docRef.current = null;
                                setFile(null);
                                setBoxes([]);
                                setNotice("");
                                setError("");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                            <X size={14} /> Change PDF
                        </button>
                    </div>

                    {/* Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={currentPage <= 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40"
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                <span className="text-xs font-bold text-slate-800">
                                    Page {currentPage} / {pageCount}
                                </span>
                                <button
                                    type="button"
                                    disabled={currentPage >= pageCount}
                                    onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                                    className="rounded-lg border border-slate-300 p-1.5 hover:bg-slate-50 disabled:opacity-40"
                                    aria-label="Next page"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>

                            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                Fill:
                                <input
                                    type="color"
                                    value={boxColor}
                                    onChange={(e) => setBoxColor(e.target.value)}
                                    className="h-7 w-9 cursor-pointer rounded border border-slate-300"
                                />
                            </label>

                            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                <input
                                    type="checkbox"
                                    className="accent-red-700"
                                    checked={showLabel}
                                    onChange={(e) => setShowLabel(e.target.checked)}
                                />
                                Stamp text:
                            </label>
                            {showLabel && (
                                <input
                                    value={boxLabel}
                                    onChange={(e) => setBoxLabel(e.target.value)}
                                    maxLength={24}
                                    className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                                />
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                disabled={!pageBoxes.length}
                                onClick={() => {
                                    const lastId = pageBoxes.at(-1)?.id;
                                    if (lastId) setBoxes((prev) => prev.filter((b) => b.id !== lastId));
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                            >
                                <Undo2 size={14} /> Undo
                            </button>
                            <button
                                type="button"
                                disabled={!pageBoxes.length}
                                onClick={() => setBoxes((prev) => prev.filter((b) => b.page !== currentPage))}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
                            >
                                <Trash2 size={14} /> Clear page
                            </button>
                            <button
                                type="button"
                                disabled={!boxes.length || !!working}
                                onClick={() => void handleExportRedacted()}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-40"
                            >
                                <Download size={15} /> Permanently Redact ({boxes.length})
                            </button>
                        </div>
                    </div>

                    <p className="text-center text-xs font-medium text-slate-600">
                        Click and drag anywhere on the page below to draw a permanent blackout box. Click any existing box&apos;s ✕ to remove it before saving.
                    </p>

                    {/* Interactive Redaction Canvas */}
                    <div className="grid place-items-center overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-4">
                        <div
                            ref={stageRef}
                            onPointerDown={onPointerDown}
                            onPointerMove={onPointerMove}
                            onPointerUp={onPointerUp}
                            className="relative inline-block cursor-crosshair touch-none select-none shadow-md"
                        >
                            <canvas ref={canvasRef} className="block max-h-[650px] w-auto max-w-full bg-white" />
                            {pageBoxes.map((b) => (
                                <div
                                    key={b.id}
                                    style={{
                                        left: `${b.x * 100}%`,
                                        top: `${b.y * 100}%`,
                                        width: `${b.w * 100}%`,
                                        height: `${b.h * 100}%`,
                                        backgroundColor: b.color,
                                    }}
                                    className="group absolute flex items-center justify-center border border-red-500/80"
                                >
                                    {b.label && (
                                        <span className="pointer-events-none truncate px-1 text-[10px] font-bold text-white">
                                            {b.label}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        onPointerDown={(e) => e.stopPropagation()}
                                        onClick={() => setBoxes((prev) => prev.filter((item) => item.id !== b.id))}
                                        aria-label="Remove redaction box"
                                        className="absolute -right-2 -top-2 hidden size-5 items-center justify-center rounded-full bg-red-700 text-[10px] font-bold text-white shadow group-hover:flex"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                            {draftBox && (
                                <div
                                    style={{
                                        left: `${draftBox.x * 100}%`,
                                        top: `${draftBox.y * 100}%`,
                                        width: `${draftBox.w * 100}%`,
                                        height: `${draftBox.h * 100}%`,
                                        backgroundColor: boxColor,
                                    }}
                                    className="pointer-events-none absolute border-2 border-dashed border-red-400 opacity-80"
                                />
                            )}
                        </div>
                    </div>

                    {working && (
                        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                            <p className="text-sm font-semibold text-blue-950">{working}</p>
                            <progress value={progress} max={1} className="mt-1.5 h-2 w-full accent-red-700" />
                        </div>
                    )}
                </div>
            )}

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
            {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">{notice}</p>}
            <p className="flex items-center justify-center gap-2 text-xs text-slate-600">
                <ShieldAlert size={15} className="text-red-700" />
                <span>Redacted pages are permanently flattened to images so covered text can never be selected or copied.</span>
                <ShieldCheck size={15} className="text-emerald-700" />
            </p>
        </section>
    );
}
