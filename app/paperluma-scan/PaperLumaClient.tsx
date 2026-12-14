"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Camera, Download, Eye, Image as ImageIcon, ScanLine, Sparkles, Trash2 } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import {
    buildScanPdf, detectPaper, drawSignature, FILTERS, fullImage, MAX_SCAN_PAGES, readPhoto, renderScan,
    SCAN_IMAGE_TYPES, validCrop, type Corners, type Point, type ScanFilter, type ScanPhoto, type Signature,
} from "@/lib/document-scan";

type ScanPage = ScanPhoto & { id: number };

const button = "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:border-red-400 disabled:opacity-40";
const primary = "rounded-lg bg-red-700 px-4 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-50";
const cornerNames = ["Top left", "Top right", "Bottom right", "Bottom left"];
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function createPage(file: File, id: number): ScanPage {
    return { file, id, rotation: 0, filter: "Original", brightness: 0, contrast: 0, signatureX: 0.9, signatureY: 0.9 };
}

function isPhoto(file: File) {
    return /^image\/(jpeg|png|webp|avif)$/i.test(file.type) || /\.(jpe?g|png|webp|avif)$/i.test(file.name);
}

function SignaturePad({ onSave }: { onSave: (signature: Signature) => void }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const strokes = useRef<Signature>([]);
    const pointer = useRef<number | null>(null);
    const [canSave, setCanSave] = useState(false);

    function draw() {
        const surface = canvas.current;
        const ctx = surface?.getContext("2d");
        if (!surface || !ctx) return;
        ctx.clearRect(0, 0, surface.width, surface.height);
        drawSignature(ctx, strokes.current, 0, 0, surface.width, surface.height);
    }

    function point(event: PointerEvent<HTMLCanvasElement>): Point {
        const bounds = event.currentTarget.getBoundingClientRect();
        return { x: clamp((event.clientX - bounds.left) / bounds.width), y: clamp((event.clientY - bounds.top) / bounds.height) };
    }

    return (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
            <p id="signature-draw-label" className="text-sm text-slate-700">Draw with your finger, mouse or stylus.</p>
            <canvas ref={canvas} width={600} height={200} aria-labelledby="signature-draw-label"
                className="block aspect-[3/1] w-full touch-none rounded border border-dashed border-slate-400"
                onPointerDown={(event) => {
                    if (pointer.current !== null || event.button !== 0) return;
                    pointer.current = event.pointerId;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    strokes.current.push([point(event)]);
                }}
                onPointerMove={(event) => {
                    if (pointer.current !== event.pointerId) return;
                    strokes.current.at(-1)?.push(point(event));
                    draw();
                    setCanSave(true);
                }}
                onLostPointerCapture={(event) => {
                    if (pointer.current === event.pointerId) pointer.current = null;
                }}
            />
            <div className="flex gap-2">
                <button type="button" className={button} onClick={() => { strokes.current = []; setCanSave(false); draw(); }}>Clear drawing</button>
                <button type="button" className={primary} disabled={!canSave} onClick={() => onSave(strokes.current.map((stroke) => [...stroke]))}>Use on this page</button>
            </div>
        </div>
    );
}

export default function PaperLumaClient() {
    const [pages, setPages] = useState<ScanPage[]>([]);
    const [selected, setSelected] = useState<number>();
    const [source, setSource] = useState<HTMLCanvasElement>();
    const [cropping, setCropping] = useState(false);
    const [showOriginal, setShowOriginal] = useState(false);
    const [a4, setA4] = useState(true);
    const [filename, setFilename] = useState("paperluma-scan");
    const [quality, setQuality] = useState(1600);
    const [signature, setSignature] = useState<Signature>([]);
    const [drawing, setDrawing] = useState(false);
    const [notice, setNotice] = useState("");
    const [previewError, setPreviewError] = useState("");
    const [progress, setProgress] = useState<number | null>(null);
    const [downloaded, setDownloaded] = useState("");
    const sequence = useRef(0);
    const preview = useRef<HTMLCanvasElement>(null);
    const cropFrame = useRef<HTMLDivElement>(null);
    const exportJob = useRef<AbortController | null>(null);
    const activeIndex = pages.findIndex((page) => page.id === selected);
    const active = pages[activeIndex];
    const activeFile = active?.file;
    const busy = progress !== null;

    useEffect(() => {
        if (!activeFile) return;
        let current = true;
        readPhoto(activeFile, 720).then((photo) => {
            if (current) setSource(photo);
        }).catch(() => {
            if (current) setPreviewError("This photo could not be opened. Replace it with a supported image.");
        });
        return () => { current = false; };
    }, [activeFile]);

    useEffect(() => {
        const target = preview.current;
        if (!target || !source || !active) return;
        const result = cropping || showOriginal ? source : renderScan(source, { ...active, a4 });
        target.width = result.width;
        target.height = result.height;
        target.getContext("2d")?.drawImage(result, 0, 0);
    }, [source, active, a4, cropping, showOriginal]);

    useEffect(() => () => exportJob.current?.abort(), []);

    function select(page: ScanPage | undefined) {
        if (page?.file !== activeFile) {
            setSource(undefined);
            setPreviewError("");
        }
        setSelected(page?.id);
        setCropping(false);
        setDrawing(false);
    }

    function update(patch: Partial<ScanPage>) {
        setPages((list) => list.map((page) => page.id === selected ? { ...page, ...patch } : page));
        setDownloaded("");
    }

    function addPhotos(files: File[], rejectedCount: number) {
        if (busy) return;
        const added = files.slice(0, MAX_SCAN_PAGES - pages.length).map((file) => createPage(file, ++sequence.current));
        setPages([...pages, ...added]);
        if (!active && added.length) select(added[0]);
        setDownloaded("");
        const messages = [];
        if (rejectedCount) messages.push("Unsupported files were skipped. Use JPG, PNG, WebP or AVIF.");
        if (added.length < files.length) messages.push(`The batch is limited to ${MAX_SCAN_PAGES} photos.`);
        setNotice(messages.join(" "));
    }

    function replacePhoto(file: File) {
        if (!isPhoto(file)) {
            setNotice("Choose a JPG, PNG, WebP or AVIF photo.");
            return;
        }
        if (file === activeFile) return;
        setSource(undefined);
        setPreviewError("");
        setCropping(false);
        setNotice("");
        update({ file, crop: undefined, rotation: 0, signature: undefined });
    }

    function removePage() {
        const remaining = pages.filter((page) => page.id !== selected);
        setPages(remaining);
        select(remaining[Math.min(activeIndex, remaining.length - 1)]);
        setDownloaded("");
    }

    function movePage(offset: number) {
        const destination = activeIndex + offset;
        const reordered = [...pages];
        [reordered[activeIndex], reordered[destination]] = [reordered[destination], reordered[activeIndex]];
        setPages(reordered);
        setDownloaded("");
    }

    const corners = cropping ? active?.crop ?? fullImage() : null;

    function startCrop() {
        if (!source || !active) return;
        if (active.crop === undefined) update({ crop: detectPaper(source) });
        setCropping(true);
    }

    function autoDetect() {
        if (!source) return;
        const detected = detectPaper(source);
        update({ crop: detected });
        setCropping(true);
        setNotice(detected ? "Paper edges detected. Check all four corners." : "Paper edges are unclear. Drag the corners to crop manually.");
    }

    function moveCorner(index: number, point: Point) {
        if (!corners) return;
        const next = [...corners] as Corners;
        next[index] = { x: clamp(point.x), y: clamp(point.y) };
        if (validCrop(next)) update({ crop: next });
    }

    async function downloadPagePng() {
        if (!active) return;
        try {
            const fullSource = await readPhoto(active.file, quality);
            const rendered = renderScan(fullSource, { ...active, a4 });
            const blob = await new Promise<Blob>((resolve, reject) =>
                rendered.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png")
            );
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${filename.trim() || "paperluma-scan"}-page-${activeIndex + 1}.png`;
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
            setDownloaded(`Page ${activeIndex + 1} downloaded as PNG.`);
        } catch {
            setNotice("Could not export this page as PNG.");
        }
    }

    async function downloadAllPngZip() {
        if (!pages.length || exportJob.current) return;
        const controller = new AbortController();
        exportJob.current = controller;
        setProgress(0);
        setNotice("");
        setDownloaded("");
        try {
            const { default: JSZip } = await import("jszip");
            const zip = new JSZip();
            const base = filename.trim().replace(/\.pdf$/i, "").replace(/[<>:"/\\|?*]/g, "_").trim() || "paperluma-scan";
            for (let i = 0; i < pages.length; i++) {
                if (controller.signal.aborted) return;
                const fullSource = await readPhoto(pages[i].file, quality);
                const rendered = renderScan(fullSource, { ...pages[i], a4 });
                const blob = await new Promise<Blob>((resolve, reject) =>
                    rendered.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG failed"))), "image/png")
                );
                zip.file(`${base}-page-${String(i + 1).padStart(2, "0")}.png`, await blob.arrayBuffer());
                setProgress(i + 1);
            }
            const zipBlob = await zip.generateAsync({ type: "blob" });
            const url = URL.createObjectURL(zipBlob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${base}-pages.zip`;
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
            setDownloaded(`${base}-pages.zip is ready (${pages.length} PNG pages).`);
        } catch {
            if (!controller.signal.aborted) setNotice("Could not create the PNG ZIP. Try a smaller export size.");
        } finally {
            exportJob.current = null;
            setProgress(null);
        }
    }

    async function download() {
        if (!pages.length || exportJob.current) return;
        const controller = new AbortController();
        exportJob.current = controller;
        setProgress(0);
        setNotice("");
        setDownloaded("");
        try {
            const name = filename.trim().replace(/\.pdf$/i, "").replace(/[<>:"/\\|?*]/g, "_").trim() || "paperluma-scan";
            const bytes = await buildScanPdf(pages, { filename: name, a4, maxEdge: quality, signal: controller.signal, onProgress: setProgress });
            if (controller.signal.aborted) return;
            const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = `${name}.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
            setDownloaded(`${name}.pdf is ready (${pages.length} ${pages.length === 1 ? "page" : "pages"}).`);
        } catch (error) {
            if (!controller.signal.aborted) setNotice(error instanceof Error && error.cause
                ? error.message
                : "The PDF could not be saved. Try the smaller export size or split the batch.");
        } finally {
            exportJob.current = null;
            setProgress(null);
        }
    }

    return (
        <section aria-label="Document scanner" className="space-y-4">
            <fieldset disabled={busy} className="min-w-0 space-y-4">
                <div>
                    {pages.length < MAX_SCAN_PAGES && (
                        <div className="space-y-2.5">
                            <FileDropzone
                                onFiles={addPhotos}
                                accept={SCAN_IMAGE_TYPES}
                                reportRejected
                                compact={pages.length > 0}
                                label={pages.length ? "Add more photos" : "Click to select document photos"}
                                hint="or drag and drop photos here"
                            />
                            <div className="flex flex-wrap items-center justify-center gap-2">
                                <label className={`inline-flex cursor-pointer items-center gap-2 ${button}`}>
                                    <Camera size={16} aria-hidden="true" /> Take photo with camera
                                    <input
                                        type="file"
                                        accept="image/*"
                                        capture="environment"
                                        className="sr-only"
                                        onChange={(event) => {
                                            const file = event.currentTarget.files?.[0];
                                            event.currentTarget.value = "";
                                            if (file) addPhotos([file], 0);
                                        }}
                                    />
                                </label>
                                {pages.length > 0 && (
                                    <button
                                        type="button"
                                        className={`inline-flex items-center gap-1.5 text-red-700 ${button}`}
                                        onClick={() => {
                                            setPages([]);
                                            select(undefined);
                                            setNotice("All pages cleared.");
                                        }}
                                    >
                                        <Trash2 size={15} aria-hidden="true" /> Clear all ({pages.length})
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                    <p className="mt-3 text-center text-sm text-gray-500">
                        {pages.length ? `${pages.length} of ${MAX_SCAN_PAGES} photos selected.` : `Add up to ${MAX_SCAN_PAGES} document photos in JPG, PNG, WebP or AVIF format.`}
                    </p>
                </div>

                {active && (
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-3">
                                <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">
                                    Page
                                    <select aria-label="Preview page" value={selected} className="w-full min-w-0 truncate rounded-lg border border-slate-300 px-2 py-2" onChange={(event) => select(pages.find((page) => page.id === Number(event.target.value)))}>
                                        {pages.map((page, index) => <option key={page.id} value={page.id}>{index + 1}. {page.file.name}</option>)}
                                    </select>
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        className={showOriginal ? primary : button}
                                        disabled={!source || cropping}
                                        onClick={() => setShowOriginal((s) => !s)}
                                    >
                                        <Eye size={15} aria-hidden="true" className="mr-1 inline" />
                                        {showOriginal ? "Showing Original" : "Compare Original"}
                                    </button>
                                    <button type="button" className={button} disabled={activeIndex === 0} onClick={() => select(pages[activeIndex - 1])}>Previous</button>
                                    <button type="button" className={button} disabled={activeIndex === pages.length - 1} onClick={() => select(pages[activeIndex + 1])}>Next</button>
                                </div>
                            </div>
                            <div className="grid min-h-56 place-items-center bg-slate-100 p-5">
                                {source ? (
                                    <div ref={cropFrame} className="relative w-full" style={{ maxWidth: cropping ? Math.min(600, source.width / source.height * 510) : 480 }}>
                                        <canvas ref={preview} role="img" aria-label={cropping ? "Original photo with crop handles" : "Processed scan preview"} className="block h-auto w-full shadow-sm" />
                                        {corners && <>
                                            <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
                                                <polygon points={corners.map(({ x, y }) => `${x * 100},${y * 100}`).join(" ")} fill="rgba(254,226,226,0.15)" stroke="#dc2626" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                                            </svg>
                                            {corners.map((point, index) => (
                                                <button key={index} type="button" aria-label={`${cornerNames[index]} crop corner. Use arrow keys to move.`}
                                                    className="absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-slate-900"
                                                    style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
                                                    onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                                                    onPointerMove={(event) => {
                                                        const bounds = cropFrame.current?.getBoundingClientRect();
                                                        if (!bounds || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                                                        moveCorner(index, { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height });
                                                    }}
                                                    onKeyDown={(event) => {
                                                        const deltas: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
                                                        const delta = deltas[event.key];
                                                        if (!delta) return;
                                                        event.preventDefault();
                                                        const step = event.shiftKey ? 0.05 : 0.01;
                                                        moveCorner(index, { x: point.x + delta.x * step, y: point.y + delta.y * step });
                                                    }}>
                                                    <span className="h-4 w-4 rounded-full border-2 border-white bg-red-600 shadow" />
                                                </button>
                                            ))}
                                        </>}
                                    </div>
                                ) : <p role="status" className="text-sm text-slate-700">{previewError || "Preparing preview…"}</p>}
                            </div>
                            <div className="flex flex-wrap gap-2 p-3">
                                <button className={button} type="button" disabled={activeIndex === 0} onClick={() => movePage(-1)}>Move earlier</button>
                                <button className={button} type="button" disabled={activeIndex === pages.length - 1} onClick={() => movePage(1)}>Move later</button>
                                <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${button}`}>Replace photo
                                    <input type="file" className="sr-only" accept={SCAN_IMAGE_TYPES} onChange={(event) => {
                                        const file = event.currentTarget.files?.[0];
                                        if (file) replacePhoto(file);
                                        event.currentTarget.value = "";
                                    }} />
                                </label>
                                <button className={button} type="button" onClick={removePage}>Remove page</button>
                            </div>
                        </div>

                        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
                            <h2 className="font-bold">Page adjustments</h2>
                            <div className="space-y-1.5">
                                <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                                    <Sparkles size={12} aria-hidden="true" /> Quick Scan Presets
                                </p>
                                <div className="grid grid-cols-2 gap-1.5">
                                    {(
                                        [
                                            { label: "Sharp Doc (B&W)", filter: FILTERS.includes("Black & white" as ScanFilter) ? ("Black & white" as ScanFilter) : FILTERS[FILTERS.length - 1], brightness: 8, contrast: 24 },
                                            { label: "Clean Enhanced", filter: FILTERS[1] ?? FILTERS[0], brightness: 6, contrast: 16 },
                                            { label: "Bright Notes", filter: FILTERS[0], brightness: 12, contrast: 14 },
                                            { label: "Reset Original", filter: "Original" as ScanFilter, brightness: 0, contrast: 0 },
                                        ]
                                    ).map((preset) => (
                                        <button
                                            key={preset.label}
                                            type="button"
                                            onClick={() => {
                                                update({ filter: preset.filter, brightness: preset.brightness, contrast: preset.contrast });
                                                setCropping(false);
                                                setShowOriginal(false);
                                            }}
                                            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-red-400 hover:bg-red-50"
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <button type="button" className={button} disabled={!source} onClick={autoDetect}><ScanLine aria-hidden="true" size={16} className="mr-1 inline" />Detect paper</button>
                                <button type="button" className={cropping ? primary : button} disabled={!source} onClick={() => cropping ? setCropping(false) : startCrop()}>{cropping ? "Preview crop" : "Edit crop"}</button>
                                <button type="button" className={button} disabled={!source} onClick={() => update({ crop: null })}>Reset crop</button>
                                <button type="button" className={button} onClick={() => { update({ rotation: (active.rotation + 270) % 360 }); setCropping(false); }}>Rotate left</button>
                                <button type="button" className={button} onClick={() => { update({ rotation: (active.rotation + 90) % 360 }); setCropping(false); }}>Rotate right</button>
                            </div>
                            <label className="block text-sm font-semibold">Filter
                                <select value={active.filter} className="mt-1 w-full rounded-lg border border-slate-300 p-2" onChange={(event) => { update({ filter: event.target.value as ScanFilter }); setCropping(false); }}>
                                    {FILTERS.map((filter) => <option key={filter}>{filter}</option>)}
                                </select>
                            </label>
                            {(["brightness", "contrast"] as const).map((setting) => (
                                <label key={setting} className="block text-sm font-semibold capitalize">{setting} <span className="font-normal">{active[setting]}</span>
                                    <input type="range" min="-40" max="40" value={active[setting]} className="mt-1 block w-full accent-red-700" onChange={(event) => { update({ [setting]: Number(event.target.value) }); setCropping(false); }} />
                                </label>
                            ))}
                            <button type="button" className={button} disabled={pages.length < 2} onClick={() => {
                                const { filter, brightness, contrast } = active;
                                setPages(pages.map((page) => ({ ...page, filter, brightness, contrast })));
                                setNotice(`Filter and adjustments applied to all ${pages.length} pages.`);
                                setDownloaded("");
                                setCropping(false);
                            }}>Apply filter and adjustments to all</button>
                            <div className="space-y-2 border-t border-slate-200 pt-4">
                                <h3 className="font-bold">Signature</h3>
                                <div className="flex flex-wrap gap-2">
                                    <button type="button" className={button} aria-expanded={drawing} onClick={() => setDrawing(!drawing)}>{drawing ? "Close drawing pad" : "Draw signature"}</button>
                                    {signature.length > 0 && <button type="button" className={button} onClick={() => { update({ signature: active.signature ? undefined : signature }); setCropping(false); }}>{active.signature ? "Remove from page" : "Add saved signature"}</button>}
                                </div>
                                {drawing && <SignaturePad onSave={(strokes) => { setSignature(strokes); update({ signature: strokes }); setDrawing(false); setCropping(false); }} />}
                                {active.signature && (["X", "Y"] as const).map((axis) => {
                                    const field = axis === "X" ? "signatureX" : "signatureY";
                                    return <label className="block text-sm" key={axis}>Signature {axis === "X" ? "horizontal" : "vertical"} position
                                        <input className="mt-1 block w-full accent-red-700" type="range" min="0" max="1" step="0.01" value={active[field]} onChange={(event) => update({ [field]: Number(event.target.value) })} />
                                    </label>;
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {!!pages.length && <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                    <label className="block text-sm font-semibold">PDF file name
                        <input value={filename} onChange={(event) => { setFilename(event.target.value); setDownloaded(""); }} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2" maxLength={90} />
                    </label>
                    <label className="block text-sm font-semibold">Export size
                        <select value={quality} onChange={(event) => { setQuality(Number(event.target.value)); setDownloaded(""); }} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2">
                            <option value={1200}>Smaller file</option>
                            <option value={1600}>Standard</option>
                            <option value={2200}>More detail</option>
                        </select>
                    </label>
                    <label className="flex items-center gap-2 py-2 text-sm font-semibold"><input type="checkbox" checked={a4} className="size-4 accent-red-700" onChange={(event) => { setA4(event.target.checked); setDownloaded(""); }} /> Fit to A4</label>
                    <button type="button" className={`inline-flex items-center gap-2 ${primary}`} onClick={download}><Download aria-hidden="true" size={18} /> Download PDF</button>
                    <button type="button" className={`inline-flex items-center gap-1.5 ${button}`} onClick={() => void downloadPagePng()}><ImageIcon aria-hidden="true" size={16} /> Page PNG</button>
                    {pages.length > 1 && (
                        <button type="button" className={`inline-flex items-center gap-1.5 ${button}`} onClick={() => void downloadAllPngZip()}><Download aria-hidden="true" size={16} /> All PNGs (ZIP)</button>
                    )}
                </div>}
            </fieldset>
            {busy && <div className="flex flex-wrap items-center gap-3" role="status">
                <label className="text-sm font-semibold">Preparing PDF · {progress} of {pages.length} pages
                    <progress className="mt-1 block w-full accent-red-700" max={pages.length} value={progress} />
                </label>
                <button type="button" className={button} onClick={() => { exportJob.current?.abort(); setNotice("Export canceled. Your photos are still available."); }}>Cancel export</button>
            </div>}
            {(notice || downloaded) && <p role="status" className="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-800">{notice || downloaded}</p>}
        </section>
    );
}
