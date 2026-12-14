"use client";

import { useMemo, useState } from "react";
import { BookOpen, Download, ShieldCheck, X } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { bytesToBlob, downloadBlob, formatBytes, getPdfPageCount } from "@/lib/pdf-utils";

type LayoutMode = "booklet" | "2up" | "4up" | "6up" | "9up";
type Paper = "A4" | "Letter";
type Orient = "landscape" | "portrait";

const LAYOUTS: { id: LayoutMode; label: string; desc: string; cols: number; rows: number; defaultOrient: Orient }[] = [
    { id: "booklet", label: "Booklet (Saddle-Stitch)", desc: "Fold printed sheets in half to make a book", cols: 2, rows: 1, defaultOrient: "landscape" },
    { id: "2up", label: "2 Pages / Sheet", desc: "Side-by-side handouts (50% less paper)", cols: 2, rows: 1, defaultOrient: "landscape" },
    { id: "4up", label: "4 Pages / Sheet (2×2)", desc: "Compact study notes & slide handouts", cols: 2, rows: 2, defaultOrient: "portrait" },
    { id: "6up", label: "6 Pages / Sheet (3×2)", desc: "Dense presentation slide decks", cols: 3, rows: 2, defaultOrient: "landscape" },
    { id: "9up", label: "9 Pages / Sheet (3×3)", desc: "Thumbnail contact sheet overview", cols: 3, rows: 3, defaultOrient: "portrait" },
];

/** Returns array of sheets; each sheet is an array of 0-based page indices (or null for blank padding). */
function planSheets(totalPages: number, mode: LayoutMode): (number | null)[][] {
    if (totalPages <= 0) return [];
    if (mode === "booklet") {
        const padded = Math.ceil(totalPages / 4) * 4;
        const sheets: (number | null)[][] = [];
        let left = padded - 1;
        let right = 0;
        let flip = false;
        while (right < left) {
            const a = left < totalPages ? left : null;
            const b = right < totalPages ? right : null;
            sheets.push(flip ? [b, a] : [a, b]);
            left -= 1;
            right += 1;
            flip = !flip;
        }
        return sheets;
    }

    const perSheet = mode === "2up" ? 2 : mode === "4up" ? 4 : mode === "6up" ? 6 : 9;
    const sheets: (number | null)[][] = [];
    for (let i = 0; i < totalPages; i += perSheet) {
        const sheet: (number | null)[] = [];
        for (let j = 0; j < perSheet; j++) {
            sheet.push(i + j < totalPages ? i + j : null);
        }
        sheets.push(sheet);
    }
    return sheets;
}

export default function BookletNupClient() {
    const [file, setFile] = useState<File | null>(null);
    const [pageCount, setPageCount] = useState(0);
    const [mode, setMode] = useState<LayoutMode>("booklet");
    const [paper, setPaper] = useState<Paper>("A4");
    const [orientation, setOrientation] = useState<Orient>("landscape");
    const [marginPt, setMarginPt] = useState(18);
    const [gapPt, setGapPt] = useState(10);
    const [drawBorder, setDrawBorder] = useState(true);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const layoutMeta = LAYOUTS.find((l) => l.id === mode) ?? LAYOUTS[0];
    const sheets = useMemo(() => planSheets(pageCount, mode), [pageCount, mode]);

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
            const count = await getPdfPageCount(picked);
            if (count < 1) throw new Error("Empty PDF");
            setFile(picked);
            setPageCount(count);
        } catch {
            setError("Could not open this PDF. It may be damaged or password-protected.");
        }
    }

    async function handleGenerate() {
        if (!file || !sheets.length || busy) return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            const { PDFDocument, rgb } = await import("pdf-lib");
            const source = await PDFDocument.load(await file.arrayBuffer());
            const outPdf = await PDFDocument.create();
            const embeddedAll = await outPdf.embedPages(source.getPages());

            const baseW = paper === "A4" ? 595.28 : 612;
            const baseH = paper === "A4" ? 841.89 : 792;
            const sheetW = orientation === "landscape" ? baseH : baseW;
            const sheetH = orientation === "landscape" ? baseW : baseH;

            const { cols, rows } = layoutMeta;
            const cellW = (sheetW - marginPt * 2 - gapPt * (cols - 1)) / cols;
            const cellH = (sheetH - marginPt * 2 - gapPt * (rows - 1)) / rows;

            for (const sheet of sheets) {
                const page = outPdf.addPage([sheetW, sheetH]);
                sheet.forEach((srcIdx, slot) => {
                    const col = slot % cols;
                    const row = Math.floor(slot / cols);
                    const cellX = marginPt + col * (cellW + gapPt);
                    const cellY = sheetH - marginPt - (row + 1) * cellH - row * gapPt;

                    if (srcIdx !== null) {
                        const emb = embeddedAll[srcIdx];
                        const scale = Math.min(cellW / emb.width, cellH / emb.height);
                        const drawW = emb.width * scale;
                        const drawH = emb.height * scale;
                        const dx = cellX + (cellW - drawW) / 2;
                        const dy = cellY + (cellH - drawH) / 2;
                        page.drawPage(emb, { x: dx, y: dy, width: drawW, height: drawH });
                        if (drawBorder) {
                            page.drawRectangle({
                                x: dx,
                                y: dy,
                                width: drawW,
                                height: drawH,
                                borderColor: rgb(0.82, 0.84, 0.88),
                                borderWidth: 0.6,
                            });
                        }
                    }
                });
            }

            const bytes = await outPdf.save();
            const base = file.name.replace(/\.pdf$/i, "");
            downloadBlob(bytesToBlob(bytes), `${base}-${mode}.pdf`);
            setNotice(`Created ${sheets.length}-sheet ${layoutMeta.label} PDF (${formatBytes(bytes.byteLength)}).`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not build the N-Up / Booklet PDF.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section aria-label="Booklet and N-Up PDF Printer" className="space-y-5">
            {!file ? (
                <FileDropzone
                    onFiles={handleFiles}
                    multiple={false}
                    label="Click or drop a PDF to create a Booklet or Multi-Page N-Up Sheet"
                    hint="100% lossless vector imposition in your browser"
                />
            ) : (
                <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{file.name}</p>
                            <p className="text-xs text-slate-600">
                                {pageCount} source pages → <strong className="text-red-700">{sheets.length} output sheet{sheets.length === 1 ? "" : "s"}</strong> ({formatBytes(file.size)})
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => { setFile(null); setPageCount(0); setNotice(""); setError(""); }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                            <X size={14} /> Change PDF
                        </button>
                    </div>

                    {/* Layout Mode Cards */}
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                        {LAYOUTS.map((l) => (
                            <button
                                key={l.id}
                                type="button"
                                onClick={() => { setMode(l.id); setOrientation(l.defaultOrient); }}
                                className={`rounded-xl border p-3 text-left transition ${
                                    mode === l.id ? "border-red-600 bg-red-50 ring-1 ring-red-600" : "border-slate-200 bg-white hover:border-red-300"
                                }`}
                            >
                                <span className="block text-sm font-bold text-slate-900">{l.label}</span>
                                <span className="mt-0.5 block text-xs text-slate-600">{l.desc}</span>
                            </button>
                        ))}
                    </div>

                    {/* Settings */}
                    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="text-xs font-bold text-slate-700">
                            Output Paper
                            <select value={paper} onChange={(e) => setPaper(e.target.value as Paper)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900">
                                <option value="A4">A4</option>
                                <option value="Letter">US Letter</option>
                            </select>
                        </label>
                        <label className="text-xs font-bold text-slate-700">
                            Sheet Orientation
                            <select value={orientation} onChange={(e) => setOrientation(e.target.value as Orient)} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900">
                                <option value="landscape">Landscape</option>
                                <option value="portrait">Portrait</option>
                            </select>
                        </label>
                        <label className="text-xs font-bold text-slate-700">
                            Outer margin: {marginPt} pt
                            <input type="range" min={0} max={48} value={marginPt} onChange={(e) => setMarginPt(Number(e.target.value))} className="mt-2.5 block w-full accent-red-700" />
                        </label>
                        <label className="text-xs font-bold text-slate-700">
                            Gap between pages: {gapPt} pt
                            <input type="range" min={0} max={30} value={gapPt} onChange={(e) => setGapPt(Number(e.target.value))} className="mt-2.5 block w-full accent-red-700" />
                        </label>
                        <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 sm:col-span-2">
                            <input type="checkbox" className="accent-red-700" checked={drawBorder} onChange={(e) => setDrawBorder(e.target.checked)} />
                            Draw subtle page border / cut guides around each page
                        </label>
                    </div>

                    {/* Visual Sheet Order Preview */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                            Imposition Preview ({sheets.length} sheets{mode === "booklet" ? " — Print double-sided, flip on short edge" : ""})
                        </h2>
                        <div className="grid max-h-56 gap-2.5 overflow-y-auto sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                            {sheets.slice(0, 24).map((sheet, idx) => (
                                <div key={idx} className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
                                    <p className="mb-1.5 text-[11px] font-bold text-slate-600">
                                        Sheet {idx + 1} {mode === "booklet" ? (idx % 2 === 0 ? "(Front)" : "(Back)") : ""}
                                    </p>
                                    <div
                                        className="grid gap-1"
                                        style={{ gridTemplateColumns: `repeat(${layoutMeta.cols}, minmax(0, 1fr))` }}
                                    >
                                        {sheet.map((pg, sIdx) => (
                                            <div
                                                key={sIdx}
                                                className={`rounded border py-2 text-center text-xs font-bold ${
                                                    pg !== null ? "border-red-200 bg-red-50 text-red-900" : "border-dashed border-slate-200 bg-slate-50 text-slate-400"
                                                }`}
                                            >
                                                {pg !== null ? `P.${pg + 1}` : "Blank"}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                        {sheets.length > 24 && <p className="mt-2 text-xs text-slate-500">+ {sheets.length - 24} more sheets</p>}
                    </div>

                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleGenerate()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-700 px-6 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-40"
                    >
                        <BookOpen size={17} /> {busy ? "Building PDF…" : `Download ${layoutMeta.label} PDF`}
                    </button>
                </div>
            )}

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
            {notice && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900"><Download size={16} /> {notice}</p>}
            <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={15} className="text-emerald-700" /> Vector-preserving booklet &amp; N-Up layout runs locally in your browser.
            </p>
        </section>
    );
}
