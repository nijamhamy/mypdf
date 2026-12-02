"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { Download, Plus, Trash2 } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { MAX_SIGNATURES, signPdf, signatureBox, type SignatureAsset, type SignMark, type SignViewport } from "@/lib/pdf-signer";
import { bytesToBlob, downloadBlob, parsePageRange, uid } from "@/lib/pdf-utils";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const action = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const field = "mt-1 block w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900";
type DocumentState = { pdf: PDFDocumentProxy; bytes: ArrayBuffer; name: string };
type PageView = { page: number; viewport: SignViewport; rendered: HTMLCanvasElement };

function Slider({ label, value, min, max, change }: { label: string; value: number; min: number; max: number; change: (n: number) => void }) {
    return <label className="block text-sm font-semibold text-gray-800">{label} · {Math.round(value * 100)}%
        <input type="range" className="mt-2 block w-full accent-red-700" min={min} max={Math.max(min, max)} step={.001} value={value} onChange={(event) => change(event.target.valueAsNumber)} />
    </label>;
}

export default function PdfSignWorkspace({ asset }: { asset?: SignatureAsset }) {
    const [source, setSource] = useState<DocumentState>();
    const [pageNumber, setPageNumber] = useState(0);
    const [view, setView] = useState<PageView>();
    const [marks, setMarks] = useState<SignMark[]>([]);
    const [selected, setSelected] = useState<string>();
    const [range, setRange] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [renderError, setRenderError] = useState("");
    const load = useRef<PDFDocumentLoadingTask | null>(null);
    const mounted = useRef(false);
    const preview = useRef<HTMLCanvasElement>(null);
    const paper = useRef<HTMLDivElement>(null);
    const drag = useRef<{ id: string; pointer: number; offsetX: number; offsetY: number } | null>(null);
    const active = marks.find((mark) => mark.id === selected && mark.page === pageNumber);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            void load.current?.destroy().catch(() => {});
        };
    }, []);

    useEffect(() => {
        if (!source) return;
        let current = true;
        let renderTask: RenderTask | undefined;
        void (async () => {
            const page = await source.pdf.getPage(pageNumber + 1);
            if (!current) return;
            const viewport = page.getViewport({ scale: 1 });
            const scaled = page.getViewport({ scale: Math.min(2.25, 1450 / Math.max(viewport.width, viewport.height)) });
            const rendered = document.createElement("canvas");
            rendered.width = Math.max(1, Math.ceil(scaled.width));
            rendered.height = Math.max(1, Math.ceil(scaled.height));
            renderTask = page.render({ canvas: rendered, viewport: scaled, background: "#ffffff" });
            try {
                await renderTask.promise;
                if (current) { setView({ page: pageNumber, viewport, rendered }); setRenderError(""); }
            } finally { page.cleanup(); }
        })().catch(() => { if (current) setRenderError("This PDF page could not be previewed."); });
        return () => { current = false; renderTask?.cancel(); };
    }, [pageNumber, source]);

    useEffect(() => {
        if (!view || !preview.current || view.page !== pageNumber) return;
        const canvas = preview.current;
        canvas.width = view.rendered.width;
        canvas.height = view.rendered.height;
        canvas.getContext("2d")?.drawImage(view.rendered, 0, 0);
    }, [view, pageNumber]);

    async function open(file: File) {
        setBusy(true);
        setNotice("");
        let task: PDFDocumentLoadingTask | undefined;
        try {
            const pdfjs = await import("pdfjs-dist");
            pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
            const bytes = await file.arrayBuffer();
            if (!mounted.current) return;
            const base = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/`;
            task = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)), cMapUrl: `${base}cmaps/`, cMapPacked: true,
                standardFontDataUrl: `${base}standard_fonts/`, wasmUrl: `${base}wasm/`, enableXfa: true });
            const pdf = await task.promise;
            if (!mounted.current) { await task.destroy(); return; }
            if (pdf.isPureXfa) throw new Error("Save this XFA form as a regular PDF before signing.");
            const old = load.current;
            load.current = task;
            setView(undefined);
            setRenderError("");
            setSource({ pdf, bytes, name: file.name });
            setPageNumber(0);
            setMarks([]);
            setSelected(undefined);
            setRange("");
            if (old) void old.destroy().catch(() => {});
        } catch (error) {
            await task?.destroy().catch(() => {});
            if (mounted.current) setNotice(error instanceof Error && error.name === "PasswordException"
                ? "Open the PDF with its password and save an unlocked copy before signing."
                : error instanceof Error ? error.message : "Could not open the PDF.");
        } finally { if (mounted.current) setBusy(false); }
    }

    function goTo(index: number) {
        setPageNumber(index); setSelected(undefined); setView(undefined); setRenderError("");
    }

    function addToCurrent() {
        if (!asset || !view || view.page !== pageNumber || marks.length >= MAX_SIGNATURES) return;
        const id = uid();
        const mark = { ...signatureBox(view.viewport, asset, .26, .56, .78), asset, viewport: view.viewport, page: pageNumber, id, opacity: 1 };
        setMarks((current) => [...current, mark]);
        setSelected(id);
        setNotice("Signature placed. Drag it or use the controls to adjust the position.");
    }

    function updateMark(id: string, patch: Partial<Pick<SignMark, "width" | "x" | "y" | "opacity">>) {
        setMarks((current) => current.map((mark) => {
            if (mark.id !== id) return mark;
            const next = { ...mark, ...patch };
            return { ...next, ...signatureBox(next.viewport, next.asset, next.width, next.x, next.y) };
        }));
    }

    function startDrag(event: PointerEvent<HTMLButtonElement>, mark: SignMark) {
        setSelected(mark.id);
        if (event.button !== 0) return;
        const bounds = paper.current?.getBoundingClientRect();
        if (!bounds?.width || !bounds.height) return;
        drag.current = { id: mark.id, pointer: event.pointerId,
            offsetX: (event.clientX - bounds.left) / bounds.width - mark.x,
            offsetY: (event.clientY - bounds.top) / bounds.height - mark.y };
        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function moveDrag(event: PointerEvent<HTMLButtonElement>) {
        const movement = drag.current;
        const bounds = paper.current?.getBoundingClientRect();
        if (!movement || movement.pointer !== event.pointerId || !bounds?.width || !bounds.height) return;
        updateMark(movement.id, { x: (event.clientX - bounds.left) / bounds.width - movement.offsetX,
            y: (event.clientY - bounds.top) / bounds.height - movement.offsetY });
    }

    async function copyToPages() {
        if (!active || !source || !range.trim() || busy) return;
        const targets = parsePageRange(range, source.pdf.numPages);
        if (!targets?.length) { setNotice(`Enter page numbers from 1 to ${source.pdf.numPages}.`); return; }
        const indices = [...new Set(targets)].filter((index) => index !== active.page);
        if (!indices.length) { setNotice("Select at least one other page."); return; }
        if (marks.length + indices.length > MAX_SIGNATURES) { setNotice(`This document supports up to ${MAX_SIGNATURES} signature placements.`); return; }
        setBusy(true);
        try {
            const copies: SignMark[] = [];
            for (const index of indices) {
                const page = await source.pdf.getPage(index + 1);
                const viewport = page.getViewport({ scale: 1 });
                copies.push({ ...active, ...signatureBox(viewport, active.asset, active.width, active.x, active.y), viewport, id: uid(), page: index });
            }
            setMarks((current) => [...current, ...copies]);
            setNotice(`Signature copied to ${copies.length} other ${copies.length === 1 ? "page" : "pages"}.`);
        } catch { setNotice("Could not copy the signature to the selected pages."); }
        finally { setBusy(false); }
    }

    async function download() {
        if (!source || !marks.length || busy) return;
        setBusy(true);
        try {
            const output = await signPdf(source.bytes, marks);
            const base = source.name.replace(/\.pdf$/i, "").replace(/[<>:"/\\|?*]/g, "_").trim() || "document";
            downloadBlob(bytesToBlob(output), `${base}-signed.pdf`);
            setNotice("Signed PDF ready.");
        } catch { setNotice("The PDF could not be saved. Check that the file is unlocked and can be edited."); }
        finally { setBusy(false); }
    }

    return <section className="space-y-4 border-t border-gray-200 pt-6" aria-labelledby="sign-pdf-heading">
        <div>
            <h2 id="sign-pdf-heading" className="text-xl font-bold text-gray-900">Place a signature on a PDF</h2>
            <p className="mt-1 text-sm text-gray-600">Choose a PDF, then place and size the signature on the page.</p>
        </div>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
            <FileDropzone onFiles={(files, rejected) => {
                if (busy) return;
                if (files[0]) void open(files[0]);
                else if (rejected) setNotice("Choose a PDF file.");
            }} multiple={false} reportRejected compact={!!source} label={source ? "Choose a different PDF" : "Click to select a PDF"} />
            {source && <>
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 p-3">
                    <p className="mr-auto min-w-0 break-all text-sm font-semibold text-gray-900">{source.name}</p>
                    <button type="button" className={button} disabled={pageNumber <= 0} onClick={() => goTo(pageNumber - 1)}>Previous</button>
                    <label className="text-sm font-semibold">Page <select className="rounded-lg border border-gray-300 bg-white p-2" value={pageNumber}
                        onChange={(event) => goTo(Number(event.target.value))}>
                        {Array.from({ length: source.pdf.numPages }, (_, index) => <option key={index} value={index}>{index + 1}</option>)}
                    </select> / {source.pdf.numPages}</label>
                    <button type="button" className={button} disabled={pageNumber >= source.pdf.numPages - 1} onClick={() => goTo(pageNumber + 1)}>Next</button>
                </div>
                <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
                    <div className="min-w-0 rounded-xl border border-gray-200 bg-gray-100 p-3 sm:p-4">
                        {view && view.page === pageNumber ? <div ref={paper} className="relative mx-auto w-full max-w-3xl bg-white shadow-sm" style={{ aspectRatio: view.viewport.width / view.viewport.height }}>
                            <canvas ref={preview} className="block h-full w-full" role="img" aria-label={`PDF page ${pageNumber + 1}`} />
                            {marks.filter((mark) => mark.page === pageNumber).map((mark, order) => (
                                <button key={mark.id} type="button" aria-label={`Signature ${order + 1} on page ${pageNumber + 1}`} aria-pressed={selected === mark.id}
                                    className={`absolute touch-none cursor-move border-2 border-dashed ${selected === mark.id ? "border-red-600" : "border-transparent hover:border-gray-400"}`}
                                    style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%`, width: `${mark.width * 100}%`, height: `${mark.height * 100}%`, backgroundImage: `url("${mark.asset.png}")`,
                                        backgroundRepeat: "no-repeat", backgroundSize: "100% 100%", backgroundOrigin: "border-box", opacity: mark.opacity }}
                                    onClick={() => setSelected(mark.id)} onPointerDown={(event) => startDrag(event, mark)} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null; }} />
                            ))}
                        </div> : <p className="py-12 text-center text-sm text-gray-700" role="status">{renderError || "Preparing page preview…"}</p>}
                    </div>
                    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
                        <button type="button" className={action} disabled={!asset || view?.page !== pageNumber || marks.length >= MAX_SIGNATURES}
                            onClick={addToCurrent}><Plus size={16} aria-hidden="true" /> Add signature to page</button>
                        {!asset && <p className="text-sm text-gray-600">Create a signature above to place it here.</p>}
                        {active && <>
                            <Slider label="Width" value={active.width} min={.02} max={.95} change={(width) => updateMark(active.id, { width })} />
                            <Slider label="Horizontal position" value={active.x} min={0} max={1 - active.width} change={(x) => updateMark(active.id, { x })} />
                            <Slider label="Vertical position" value={active.y} min={0} max={1 - active.height} change={(y) => updateMark(active.id, { y })} />
                            <Slider label="Opacity" value={active.opacity} min={.2} max={1} change={(opacity) => updateMark(active.id, { opacity })} />
                            <button type="button" className={button} onClick={() => {
                                setMarks((current) => current.filter((mark) => mark.id !== active.id)); setSelected(undefined);
                            }}><Trash2 size={16} aria-hidden="true" /> Remove selected</button>
                            {source.pdf.numPages > 1 && <div className="space-y-2 border-t border-gray-100 pt-3">
                                <label className="block text-sm font-semibold">Copy to other pages<input className={field} value={range} maxLength={400} placeholder="2-4, 6" onChange={(event) => setRange(event.target.value)} /></label>
                                <button type="button" className={button} disabled={!range.trim()} onClick={() => void copyToPages()}>Copy signature</button>
                            </div>}
                        </>}
                        <div className="space-y-2 border-t border-gray-100 pt-3">
                            <p className="text-sm text-gray-700">{marks.length} of {MAX_SIGNATURES} signature placements.</p>
                            <button className={action} type="button" disabled={!marks.length} onClick={() => void download()}><Download size={16} aria-hidden="true" /> Download signed PDF</button>
                        </div>
                    </div>
                </div>
            </>}
        </fieldset>
        <p role="status" className="min-h-5 text-sm text-gray-700">{busy ? "Working on your PDF…" : notice}</p>
    </section>;
}
