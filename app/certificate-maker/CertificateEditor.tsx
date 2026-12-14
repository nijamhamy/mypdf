"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { AlignCenterHorizontal, AlignCenterVertical, ArrowDown, ArrowUp, Copy, Download, ImagePlus, Layers3, Redo2, Trash2, Type, Undo2, Users } from "lucide-react";
import {
    baseLayer, dimensions, FONTS, fontUrl, fromTemplate, layoutText, MAX_LAYERS, MOTIFS, parseProject, SHAPES, TEMPLATES,
    textLayer, type Certificate, type Font, type Layer, type Orientation, type Paper, type Shape, type Template,
} from "@/lib/certificate";
import {
    downloadFile, fileStem, importCertificate, localDraft, pngFromSvg, printCertificate, projectFile,
    readCertificateImage, standaloneSvg,
} from "@/lib/certificate-browser";
import Artwork, { TemplateThumbnail } from "./Artwork";
import DesignDrawer from "@/components/DesignDrawer";
import { DEFAULT_QR_STYLE, qrMatrix, qrPayload } from "@/lib/qr-code";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-500 disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const control = "mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2 text-sm text-gray-900";
const defaultProject = () => fromTemplate(TEMPLATES[0]);
const clamp = (number: number, min: number, max: number) => Math.min(max, Math.max(min, number));
type History = { past: Certificate[]; current: Certificate; future: Certificate[] };
type Drag = { id: string; pointer: number; originX: number; originY: number; startX: number; startY: number; width: number; height: number; snap: boolean };

function Field({ label, children }: { label: string; children: ReactNode }) {
    return <label className="block min-w-0 text-sm font-semibold text-gray-700">{label}{children}</label>;
}

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
    const [draft, setDraft] = useState<string>();
    return <Field label={label}><input type="number" className={control} value={draft ?? Math.round(value * 10) / 10}
        min={min} max={max} step="any" onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={(event) => {
            const next = event.currentTarget.valueAsNumber;
            if (draft !== undefined && Number.isFinite(next)) onChange(clamp(next, min, max));
            setDraft(undefined);
        }} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} /></Field>;
}

function ColorField({ label, color, onChange }: { label: string; color: string; onChange: (color: string) => void }) {
    return <Field label={label}><input type="color" className="mt-1 block h-10 w-full cursor-pointer rounded-lg border border-gray-300 bg-white p-1" value={color === "none" ? "#ffffff" : color} onChange={(event) => onChange(event.currentTarget.value)} /></Field>;
}

export default function CertificateEditor() {
    const [history, setHistory] = useState<History>(() => ({ past: [], current: defaultProject(), future: [] }));
    const [selected, setSelected] = useState("recipient");
    const [gallery, setGallery] = useState<Orientation>("landscape");
    const [snap, setSnap] = useState(false);
    const [shape, setShape] = useState<Shape>("seal");
    const [qrDraft, setQrDraft] = useState("");
    const [qrFormat, setQrFormat] = useState<"url" | "text">("url");
    const [batchNames, setBatchNames] = useState("");
    const [batchStatus, setBatchStatus] = useState("");
    const [loaded, setLoaded] = useState(false);
    const [storage, setStorage] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);
    const [position, setPosition] = useState<{ id: string; x: number; y: number }>();
    const svg = useRef<SVGSVGElement>(null);
    const draft = useRef<Drag | null>(null);
    const movement = useRef<typeof position>(undefined);
    const project = history.current;
    const active = project.layers.find((layer) => layer.id === selected);
    const layerIndex = project.layers.findIndex((layer) => layer.id === selected);
    const size = dimensions(project.paper, project.orientation);
    const shown = position ? { ...project, layers: project.layers.map((layer) => layer.id === position.id ? { ...layer, x: position.x, y: position.y } : layer) } : project;
    const fonts = [...new Set(project.layers.flatMap((layer) => layer.type === "text" && layer.font !== "System" ? [layer.font] : []))].sort();
    const stylesheet = fonts.length ? fontUrl(fonts) : null;

    useEffect(() => {
        let current = true;
        localDraft().then((saved) => {
            if (!current || !saved) return;
            const restored = parseProject(saved);
            setHistory({ past: [], current: restored, future: [] });
            setGallery(restored.orientation);
            setSelected(restored.layers.at(-1)?.id ?? "");
        }).catch(() => { if (current) setStorage("Local draft storage is unavailable. Save a project file to keep your edits."); })
            .finally(() => { if (current) setLoaded(true); });
        return () => { current = false; };
    }, []);

    useEffect(() => {
        if (!loaded) return;
        let current = true;
        localDraft(project).then(() => { if (current) setStorage("Draft saved on this device."); })
            .catch(() => { if (current) setStorage("Local draft could not be saved. Download the project file to keep your edits."); });
        return () => { current = false; };
    }, [loaded, project]);

    useEffect(() => {
        if (!stylesheet) return;
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = stylesheet;
        link.onload = () => { if (svg.current) layoutText(svg.current); };
        document.head.append(link);
        return () => link.remove();
    }, [stylesheet]);

    function commit(update: (before: Certificate) => Certificate) {
        setHistory((previous) => {
            const current = update(previous.current);
            if (current === previous.current) return previous;
            return { past: [...previous.past.slice(-29), previous.current], current, future: [] };
        });
    }

    function undo() {
        setHistory((previous) => {
            const current = previous.past.at(-1);
            return current ? { past: previous.past.slice(0, -1), current, future: [previous.current, ...previous.future] } : previous;
        });
    }

    function redo() {
        setHistory((previous) => {
            const [current, ...future] = previous.future;
            return current ? { past: [...previous.past, previous.current], current, future } : previous;
        });
    }

    function updatePage(patch: Partial<Certificate>) {
        commit((current) => ({ ...current, ...patch }));
    }

    function patchLayer(patch: Partial<Layer>, id = selected) {
        commit((current) => ({ ...current, layers: current.layers.map((layer) => layer.id === id ? { ...layer, ...patch } as Layer : layer) }));
    }

    function addLayer(layer: Layer) {
        if (project.layers.length >= MAX_LAYERS) { setNotice(`A project supports up to ${MAX_LAYERS} layers.`); return; }
        if (layer.type === "image") {
            try { projectFile({ ...project, layers: [...project.layers, layer] }); }
            catch { setNotice("Remove some large images before adding another image."); return; }
        }
        commit((current) => ({ ...current, layers: [...current.layers, layer] }));
        setSelected(layer.id);
    }

    function placeTemplate(template: Template) {
        const design = fromTemplate(template);
        commit(() => design);
        setSelected("recipient");
        setNotice(`${template.name} applied.`);
    }

    function moveLayer(offset: number) {
        if (layerIndex < 0 || layerIndex + offset < 0 || layerIndex + offset >= project.layers.length) return;
        commit((current) => {
            const layers = [...current.layers];
            [layers[layerIndex], layers[layerIndex + offset]] = [layers[layerIndex + offset], layers[layerIndex]];
            return { ...current, layers };
        });
    }

    function removeLayer() {
        if (!active || active.locked) return;
        commit((current) => ({ ...current, layers: current.layers.filter(({ id }) => id !== active.id) }));
        setSelected("");
    }

    function insertQr() {
        try {
            const payload = qrPayload(qrFormat, { [qrFormat]: qrDraft });
            qrMatrix(payload, DEFAULT_QR_STYLE);
            addLayer({ ...baseLayer(crypto.randomUUID(), "QR code"), type: "qr", payload, width: 14, x: 85, y: 83 });
            setQrDraft("");
        } catch (error) { setNotice(error instanceof Error ? error.message : "The QR code could not be added."); }
    }

    function startDrag(event: PointerEvent<SVGGElement>, layer: Layer) {
        if (event.button !== 0 || busy) return;
        event.stopPropagation();
        setSelected(layer.id);
        if (layer.locked) return;
        const bounds = svg.current?.getBoundingClientRect();
        if (!bounds?.width || !bounds.height) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        draft.current = { id: layer.id, pointer: event.pointerId, originX: layer.x, originY: layer.y,
            startX: event.clientX, startY: event.clientY, width: bounds.width, height: bounds.height, snap };
    }

    function dragLayer(event: PointerEvent<HTMLDivElement>) {
        const drag = draft.current;
        if (!drag || drag.pointer !== event.pointerId) return;
        const x = drag.originX + (event.clientX - drag.startX) / drag.width * 100;
        const y = drag.originY + (event.clientY - drag.startY) / drag.height * 100;
        const grid = (value: number) => clamp(drag.snap ? Math.round(value / 2) * 2 : value, 0, 100);
        const next = { id: drag.id, x: grid(x), y: grid(y) };
        movement.current = next;
        setPosition(next);
    }

    function finishDrag(event: PointerEvent<HTMLDivElement>) {
        if (draft.current?.pointer !== event.pointerId) return;
        const next = movement.current;
        if (event.type === "pointerup" && next) patchLayer({ x: next.x, y: next.y }, next.id);
        draft.current = null;
        movement.current = undefined;
        setPosition(undefined);
    }

    async function insertImage(file: File) {
        setBusy(true);
        try {
            const { src, ratio } = await readCertificateImage(file);
            const width = Math.min(28, 24 * ratio * size.height / size.width);
            const layer: Layer = { ...baseLayer(crypto.randomUUID(), file.name.slice(0, 120)), type: "image", src,
                width: Math.max(1, width), height: Math.max(1, width * size.width / size.height / ratio), fit: "contain" };
            addLayer(layer);
        } catch (error) { setNotice(error instanceof Error ? error.message : "Image could not be opened."); }
        finally { setBusy(false); }
    }

    async function openProject(file: File) {
        setBusy(true);
        try {
            const opened = await importCertificate(file);
            commit(() => opened);
            setSelected(opened.layers.at(-1)?.id ?? "");
            setGallery(opened.orientation);
            setNotice("Certificate project opened.");
        } catch { setNotice("This file could not be opened. Choose a valid Certificate Maker project under 24 MB."); }
        finally { setBusy(false); }
    }

    async function exportDesign(format: "svg" | "png" | "pdf" | "print" | "project") {
        const image = svg.current;
        if (!image || busy) return;
        setBusy(true);
        setNotice("");
        try {
            const name = fileStem(project.title);
            if (format === "project") downloadFile(projectFile(project), `${name}.certificate.json`);
            else if (format === "print") {
                await printCertificate(image, project);
                setNotice("Choose Save as PDF in the print dialog.");
                return;
            } else if (format === "pdf") {
                const markup = await standaloneSvg(image, project);
                const pngBlob = await pngFromSvg(markup, project);
                const { PDFDocument } = await import("pdf-lib");
                const pdfDoc = await PDFDocument.create();
                const pageW = project.paper === "Letter" ? (project.orientation === "landscape" ? 792 : 612) : (project.orientation === "landscape" ? 841.89 : 595.28);
                const pageH = project.paper === "Letter" ? (project.orientation === "landscape" ? 612 : 792) : (project.orientation === "landscape" ? 595.28 : 841.89);
                const page = pdfDoc.addPage([pageW, pageH]);
                const embedded = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
                page.drawImage(embedded, { x: 0, y: 0, width: pageW, height: pageH });
                const bytes = await pdfDoc.save();
                downloadFile(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), `${name}.pdf`);
            } else {
                const markup = await standaloneSvg(image, project);
                const content = format === "png" ? await pngFromSvg(markup, project) : new Blob([markup], { type: "image/svg+xml" });
                downloadFile(content, `${name}.${format}`);
            }
            setNotice(format === "project" ? "Editable project downloaded." : `${format.toUpperCase()} downloaded.`);
        } catch (error) { setNotice(error instanceof Error ? error.message : "The certificate could not be exported."); }
        finally { setBusy(false); }
    }

    async function exportBatchZip() {
        const image = svg.current;
        const names = batchNames.split(/\r?\n/).map((n) => n.trim()).filter(Boolean).slice(0, 50);
        if (!image || !names.length || busy) return;
        const targetLayer = project.layers.find((l) => l.id === "recipient" && l.type === "text")
            ?? project.layers.find((l) => l.id === selected && l.type === "text")
            ?? project.layers.find((l) => l.type === "text");
        if (!targetLayer || targetLayer.type !== "text") {
            setNotice("Add a text layer for the recipient name before running batch export.");
            return;
        }
        setBusy(true);
        setNotice("");
        setBatchStatus(`Generating 1 of ${names.length}…`);
        const originalText = targetLayer.text;
        try {
            const { default: JSZip } = await import("jszip");
            const zip = new JSZip();
            for (let i = 0; i < names.length; i++) {
                const person = names[i];
                setBatchStatus(`Rendering ${i + 1} of ${names.length}: ${person}`);
                const clone = image.cloneNode(true) as SVGSVGElement;
                const textEl = clone.querySelector(`[data-layer-id="${targetLayer.id}"]`) ??
                    [...clone.querySelectorAll("text, tspan")].find((el) => el.textContent?.trim() === originalText.trim());
                if (textEl) {
                    const tspans = textEl.querySelectorAll("tspan");
                    if (tspans.length > 0) {
                        tspans[0].textContent = person;
                        for (let t = 1; t < tspans.length; t++) tspans[t].textContent = "";
                    } else {
                        textEl.textContent = person;
                    }
                }
                const variantProject: Certificate = {
                    ...project,
                    layers: project.layers.map((l) => l.id === targetLayer.id && l.type === "text" ? { ...l, text: person } : l),
                };
                const markup = await standaloneSvg(clone, variantProject);
                const pngBlob = await pngFromSvg(markup, variantProject);
                zip.file(`${String(i + 1).padStart(2, "0")}-${fileStem(person)}.png`, await pngBlob.arrayBuffer());
            }
            const zipBlob = await zip.generateAsync({ type: "blob" });
            downloadFile(zipBlob, `${fileStem(project.title)}-batch.zip`);
            setNotice(`Generated ${names.length} certificates in ${fileStem(project.title)}-batch.zip.`);
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "Batch certificate export failed.");
        } finally {
            setBatchStatus("");
            setBusy(false);
        }
    }

    return (
        <div onKeyDown={(event) => {
            const target = event.target;
            if (target instanceof HTMLElement && (target.matches("input, textarea, select") || target.isContentEditable)) return;
            if (busy || !loaded) return;
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
                event.preventDefault();
                if (event.shiftKey) redo(); else undo();
            }
            if (event.key === "Delete") { event.preventDefault(); removeLayer(); }
        }}>
            <fieldset disabled={busy || !loaded} className="min-w-0 space-y-5">
                <DesignDrawer title="Certificate templates" count={TEMPLATES.length} previewId="certificate-preview">{(close) => <>
                    <div className="mb-4 flex flex-wrap gap-2">
                        {(["landscape", "portrait"] as const).map((type) => <button key={type} type="button" aria-pressed={gallery === type}
                            className={gallery === type ? primary : button} onClick={() => setGallery(type)}>
                            {type === "landscape" ? "Landscape" : "Portrait"}
                        </button>)}
                    </div>
                    <div className="grid grid-cols-2 items-start gap-3">
                        {TEMPLATES.filter((template) => template.orientation === gallery).map((template) => (
                            <button key={template.id} type="button" className="overflow-hidden rounded-lg border border-gray-200 bg-white text-left hover:border-red-500 focus-visible:ring-2 focus-visible:ring-red-700"
                                onClick={() => { placeTemplate(template); close(); }}>
                                <TemplateThumbnail template={template} />
                                <span className="block px-2 py-1.5 text-xs font-semibold text-gray-800">{template.name}</span>
                            </button>
                        ))}
                    </div>
                </>}</DesignDrawer>

                <div className="flex flex-wrap items-center gap-2">
                    <button className={button} type="button" onClick={() => {
                        commit((current) => ({ ...current, title: "Untitled certificate", motif: "none", layers: [] }));
                        setSelected("");
                        setNotice("Blank certificate created. Add a text, shape or image layer.");
                    }}>Start blank</button>
                    <button className={button} type="button" disabled={!history.past.length} onClick={undo}><Undo2 size={16} aria-hidden="true" /> Undo</button>
                    <button className={button} type="button" disabled={!history.future.length} onClick={redo}><Redo2 size={16} aria-hidden="true" /> Redo</button>
                    <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${button}`}>Import project
                        <input type="file" accept=".json,application/json" className="sr-only" onChange={(event) => {
                            const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void openProject(file);
                        }} />
                    </label>
                    <button className={button} type="button" onClick={() => void exportDesign("project")}>Save project</button>
                </div>

                <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_305px]">
                    <div className="min-w-0 space-y-3">
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 p-3">
                            <button className={button} type="button" onClick={() => addLayer({ ...textLayer(crypto.randomUUID()), color: project.ink })}><Type size={16} aria-hidden="true" /> Add text</button>
                            <select aria-label="Shape type" className="min-h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm capitalize" value={shape} onChange={(event) => setShape(event.currentTarget.value as Shape)}>
                                {SHAPES.map((item) => <option key={item}>{item}</option>)}
                            </select>
                            <button className={button} type="button" onClick={() => addLayer({ ...baseLayer(crypto.randomUUID(), shape), type: "shape", shape, width: 17, height: 18, fill: shape === "line" ? "none" : project.accent, stroke: project.ink, strokeWidth: 2 })}>Add shape</button>
                            <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${button}`}><ImagePlus size={16} aria-hidden="true" /> Add image
                                <input type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" className="sr-only" onChange={(event) => {
                                    const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void insertImage(file);
                                }} />
                            </label>
                            <label className="flex items-center gap-2 px-2 text-sm font-medium"><input type="checkbox" className="accent-red-700" checked={snap} onChange={(event) => setSnap(event.currentTarget.checked)} /> Snap to grid</label>
                        </div>
                        <details className="rounded-xl border border-gray-200 p-3">
                            <summary className="cursor-pointer text-sm font-semibold text-gray-900">Add QR Code</summary>
                            <div className="mt-3 flex flex-wrap items-end gap-3">
                                <Field label="Content type"><select className={control} value={qrFormat} onChange={(event) => setQrFormat(event.currentTarget.value as "url" | "text")}>
                                    <option value="url">Website link</option><option value="text">Plain text</option>
                                </select></Field>
                                <div className="min-w-48 flex-1">
                                    <Field label={qrFormat === "url" ? "Website or verification URL" : "Text to encode"}>
                                        <input className={control} value={qrDraft} maxLength={2000} onChange={(event) => setQrDraft(event.currentTarget.value)} />
                                    </Field>
                                </div>
                                <button className={button} type="button" disabled={!qrDraft.trim() || project.layers.length >= MAX_LAYERS} onClick={insertQr}>Insert QR code</button>
                            </div>
                            <p className="mt-2 text-sm text-gray-600">For certificate verification, enter the URL of your published verification record.</p>
                        </details>
                        <div className="rounded-xl border border-gray-200 bg-gray-100 p-3 sm:p-5" onPointerMove={dragLayer} onPointerUp={finishDrag}
                            onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}>
                            <div id="certificate-preview" tabIndex={-1} aria-label="Certificate preview" className={`mx-auto scroll-mt-24 overflow-hidden shadow-md ${project.orientation === "portrait" ? "max-w-md" : ""}`}>
                                <Artwork project={shown} selected={selected} artworkRef={svg} onLayerDown={startDrag} />
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button className={primary} type="button" onClick={() => void exportDesign("pdf")}><Download size={16} aria-hidden="true" /> Download PDF</button>
                            <button className={button} type="button" onClick={() => void exportDesign("png")}>Download PNG</button>
                            <button className={button} type="button" onClick={() => void exportDesign("svg")}>Download SVG</button>
                            <button className={button} type="button" onClick={() => void exportDesign("print")}>Print dialog</button>
                        </div>
                        <p className="text-sm text-gray-600">Download PDF saves a print-ready PDF directly. SVG keeps vector artwork editable. PNG exports at print-size resolution.</p>

                        <details className="rounded-xl border border-gray-200 bg-gray-50 p-3.5">
                            <summary className="flex cursor-pointer items-center gap-2 text-sm font-bold text-gray-900">
                                <Users size={16} className="text-red-700" aria-hidden="true" /> Batch Generate Certificates (Bulk Names → ZIP)
                            </summary>
                            <div className="mt-3 space-y-2.5">
                                <p className="text-xs text-gray-600">
                                    Paste up to 50 recipient names (one per line). The tool replaces the recipient name layer for each person and downloads all certificates as PNGs in a single ZIP archive.
                                </p>
                                <textarea
                                    rows={4}
                                    className={control}
                                    placeholder={"Amina Patel\nLiam Chen\nNadia Rahman"}
                                    value={batchNames}
                                    onChange={(e) => setBatchNames(e.target.value)}
                                />
                                <div className="flex flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        className={primary}
                                        disabled={!batchNames.trim()}
                                        onClick={() => void exportBatchZip()}
                                    >
                                        <Download size={15} aria-hidden="true" /> Generate Batch ZIP ({Math.min(50, batchNames.split(/\r?\n/).filter((l) => l.trim()).length)})
                                    </button>
                                    {batchStatus && <span className="text-xs font-semibold text-gray-700">{batchStatus}</span>}
                                </div>
                            </div>
                        </details>
                    </div>

                    <aside className="min-w-0 space-y-4" aria-label="Certificate settings">
                        <details open className="rounded-xl border border-gray-200 p-3">
                            <summary className="cursor-pointer font-bold">Page setup</summary>
                            <div className="mt-3 grid grid-cols-2 gap-3">
                                <div className="col-span-2"><Field label="Project name"><input className={control} value={project.title} maxLength={100} onChange={(event) => updatePage({ title: event.currentTarget.value })} /></Field></div>
                                <Field label="Paper"><select className={control} value={project.paper} onChange={(event) => updatePage({ paper: event.currentTarget.value as Paper })}><option>A4</option><option>Letter</option></select></Field>
                                <Field label="Orientation"><select className={control} value={project.orientation} onChange={(event) => updatePage({ orientation: event.currentTarget.value as Orientation })}><option value="landscape">Landscape</option><option value="portrait">Portrait</option></select></Field>
                                <Field label="Border design"><select className={`${control} capitalize`} value={project.motif} onChange={(event) => updatePage({ motif: event.currentTarget.value as Certificate["motif"] })}>{MOTIFS.map((motif) => <option key={motif}>{motif}</option>)}</select></Field>
                                <ColorField label="Background" color={project.background} onChange={(background) => updatePage({ background })} />
                                <ColorField label="Accent" color={project.accent} onChange={(accent) => updatePage({ accent })} />
                                <ColorField label="Frame ink" color={project.ink} onChange={(ink) => updatePage({ ink })} />
                            </div>
                        </details>

                        <section className="space-y-3 rounded-xl border border-gray-200 p-3" aria-label="Layers">
                            <h2 className="flex items-center gap-2 font-bold"><Layers3 size={17} aria-hidden="true" /> Layers</h2>
                            {project.layers.length ? <ol className="max-h-44 space-y-1 overflow-auto">
                                {[...project.layers].reverse().map((layer) => (
                                    <li key={layer.id}><button className={`block w-full truncate rounded-md px-2 py-1.5 text-left text-sm ${selected === layer.id ? "bg-red-50 font-semibold text-red-800" : "hover:bg-gray-100"}`}
                                        aria-pressed={selected === layer.id} type="button" onClick={() => setSelected(layer.id)}>{layer.name}{layer.locked ? " · locked" : ""}</button></li>
                                ))}
                            </ol> : <p className="text-sm text-gray-600">Add a layer to start editing.</p>}
                            {active && <>
                                <div className="flex flex-wrap gap-2">
                                    <button className={button} type="button" aria-label="Bring forward" disabled={layerIndex === project.layers.length - 1} onClick={() => moveLayer(1)}><ArrowUp size={16} aria-hidden="true" /></button>
                                    <button className={button} type="button" aria-label="Send backward" disabled={layerIndex <= 0} onClick={() => moveLayer(-1)}><ArrowDown size={16} aria-hidden="true" /></button>
                                    <button className={button} type="button" aria-label="Duplicate layer" onClick={() => addLayer({ ...active, id: crypto.randomUUID(), name: `${active.name.slice(0, 115)} copy`, x: Math.min(100, active.x + 2), y: Math.min(100, active.y + 2), locked: false })}><Copy size={16} aria-hidden="true" /></button>
                                    <button className={button} type="button" aria-label="Center horizontally" title="Center horizontally (X = 50%)" disabled={active.locked} onClick={() => patchLayer({ x: 50 })}><AlignCenterHorizontal size={16} aria-hidden="true" /></button>
                                    <button className={button} type="button" aria-label="Center vertically" title="Center vertically (Y = 50%)" disabled={active.locked} onClick={() => patchLayer({ y: 50 })}><AlignCenterVertical size={16} aria-hidden="true" /></button>
                                    <button className={button} type="button" aria-label="Delete layer" disabled={active.locked} onClick={removeLayer}><Trash2 size={16} aria-hidden="true" /></button>
                                </div>
                                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={active.locked} onChange={(event) => patchLayer({ locked: event.currentTarget.checked })} /> Lock layer</label>
                                <fieldset disabled={active.locked} className="grid min-w-0 grid-cols-2 gap-3 border-t border-gray-100 pt-3">
                                    <div className="col-span-2"><Field label="Layer name"><input className={control} maxLength={120} value={active.name} onChange={(event) => patchLayer({ name: event.currentTarget.value })} /></Field></div>
                                    {active.type === "text" && <>
                                        <div className="col-span-2"><Field label="Text"><textarea className={control} rows={3} maxLength={1200} value={active.text} dir={active.direction} onChange={(event) => patchLayer({ text: event.currentTarget.value })} /></Field></div>
                                        <div className="col-span-2"><Field label="Font"><select className={control} value={active.font} onChange={(event) => patchLayer({ font: event.currentTarget.value as Font })}>
                                            {Object.entries(FONTS).map(([font, script]) => <option key={font} value={font}>{font} · {script}</option>)}
                                        </select></Field></div>
                                        <NumberField label="Font size" value={active.size} min={8} max={200} onChange={(size) => patchLayer({ size })} />
                                        <ColorField label="Text color" color={active.color} onChange={(color) => patchLayer({ color })} />
                                        <Field label="Alignment"><select className={control} value={active.align} onChange={(event) => patchLayer({ align: event.currentTarget.value as typeof active.align })}><option>left</option><option>center</option><option>right</option></select></Field>
                                        <Field label="Direction"><select className={control} value={active.direction} onChange={(event) => patchLayer({ direction: event.currentTarget.value as typeof active.direction })}><option value="auto">Auto</option><option value="ltr">Left to right</option><option value="rtl">Right to left</option></select></Field>
                                        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active.weight === 700} onChange={(event) => patchLayer({ weight: event.currentTarget.checked ? 700 : 400 })} /> Bold</label>
                                        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active.italic} onChange={(event) => patchLayer({ italic: event.currentTarget.checked })} /> Italic</label>
                                    </>}
                                    {active.type === "shape" && <>
                                        <ColorField label="Fill" color={active.fill} onChange={(fill) => patchLayer({ fill })} />
                                        <ColorField label="Stroke" color={active.stroke} onChange={(stroke) => patchLayer({ stroke })} />
                                        <NumberField label="Stroke width" value={active.strokeWidth} min={0} max={24} onChange={(strokeWidth) => patchLayer({ strokeWidth })} />
                                        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active.fill === "none"} onChange={(event) => patchLayer({ fill: event.currentTarget.checked ? "none" : project.accent })} /> No fill</label>
                                    </>}
                                    {active.type === "image" && <Field label="Image fit"><select className={control} value={active.fit} onChange={(event) => patchLayer({ fit: event.currentTarget.value as typeof active.fit })}><option>contain</option><option>cover</option></select></Field>}
                                    {active.type === "qr" && <div className="col-span-2"><Field label="QR content">
                                        <textarea key={`${active.id}-${active.payload}`} className={control} defaultValue={active.payload} maxLength={2953} rows={2} onBlur={(event) => {
                                            const payload = event.currentTarget.value;
                                            if (payload === active.payload) return;
                                            try {
                                                qrMatrix(payload, DEFAULT_QR_STYLE);
                                                patchLayer({ payload });
                                                setNotice("QR code updated.");
                                            } catch (error) {
                                                event.currentTarget.value = active.payload;
                                                setNotice(error instanceof Error ? error.message : "The QR code could not be updated.");
                                            }
                                        }} />
                                    </Field></div>}
                                    <NumberField label="Width (%)" value={active.width} min={1} max={100} onChange={(width) => patchLayer({ width })} />
                                    {(active.type === "image" || active.type === "shape") && <NumberField label="Height (%)" value={active.height} min={1} max={100} onChange={(height) => patchLayer({ height })} />}
                                    <NumberField label="X position (%)" value={active.x} min={0} max={100} onChange={(x) => patchLayer({ x })} />
                                    <NumberField label="Y position (%)" value={active.y} min={0} max={100} onChange={(y) => patchLayer({ y })} />
                                    <NumberField label="Rotation (°)" value={active.rotation} min={-180} max={180} onChange={(rotation) => patchLayer({ rotation })} />
                                    {active.type !== "qr" && <NumberField label="Opacity (%)" value={active.opacity} min={0} max={100} onChange={(opacity) => patchLayer({ opacity })} />}
                                </fieldset>
                            </>}
                        </section>
                    </aside>
                </div>
            </fieldset>
            <p role="status" className="mt-3 min-h-5 text-sm text-gray-700">{busy ? "Preparing your file…" : notice || storage || "Opening local draft…"}</p>
        </div>
    );
}
