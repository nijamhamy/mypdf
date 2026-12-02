"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileText, Layers3, X } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { flattenFormFields, flattenPdfPages, type FlattenOptions } from "@/lib/flatten-pdf";
import { bytesToBlob, downloadBlob, formatBytes, uid } from "@/lib/pdf-utils";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const input = "mt-1 block w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900";
const LIMIT = 20;
type Item = { id: string; file: File };
type Result = { id: string; name: string; blob: Blob; detail: string };
const optionsStart: FlattenOptions = { mode: "forms", dpi: 180, format: "png", quality: .9, password: "" };

function uniqueName(file: string, names: Set<string>) {
    const base = file.replace(/\.pdf$/i, "").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim().slice(0, 140) || "document";
    let name = `${base}-flattened.pdf`;
    for (let suffix = 2; names.has(name.toLowerCase()); suffix++) name = `${base}-flattened-${suffix}.pdf`;
    names.add(name.toLowerCase());
    return name;
}

export default function FlattenPdfClient() {
    const [items, setItems] = useState<Item[]>([]);
    const [options, setOptions] = useState(optionsStart);
    const [results, setResults] = useState<Result[]>([]);
    const [errors, setErrors] = useState<{ id: string; name: string; detail: string }[]>([]);
    const [working, setWorking] = useState("");
    const [zipping, setZipping] = useState(false);
    const [notice, setNotice] = useState("");
    const [preview, setPreview] = useState<Result>();
    const [previewUrl, setPreviewUrl] = useState("");
    const job = useRef<AbortController | null>(null);
    const busy = !!working || zipping;

    useEffect(() => {
        if (!preview) return;
        const url = URL.createObjectURL(preview.blob);
        setPreviewUrl(url);
        return () => { URL.revokeObjectURL(url); };
    }, [preview]);
    useEffect(() => () => job.current?.abort(), []);

    function clearOutput() {
        setResults([]);
        setErrors([]);
        setPreview(undefined);
        setPreviewUrl("");
    }

    function addFiles(files: File[], rejected: number) {
        if (busy) return;
        const available = LIMIT - items.length;
        const added = files.slice(0, available).map((file) => ({ id: uid(), file }));
        setItems((current) => [...current, ...added]);
        if (added.length) clearOutput();
        setNotice([rejected ? "Choose PDF files only." : "", files.length > available ? `A batch holds up to ${LIMIT} files.` : ""].filter(Boolean).join(" "));
    }

    function update(patch: Partial<FlattenOptions>) {
        setOptions((current) => ({ ...current, ...patch }));
        clearOutput();
        setNotice("");
    }

    async function flatten() {
        if (!items.length || job.current) return;
        const controller = new AbortController();
        job.current = controller;
        const { signal } = controller;
        const seen = new Set<string>();
        clearOutput();
        setNotice("");
        try {
            for (const [index, item] of items.entries()) {
                if (signal.aborted) break;
                const label = `File ${index + 1} of ${items.length}`;
                setWorking(label);
                try {
                    const source = await item.file.arrayBuffer();
                    signal.throwIfAborted();
                    const flattened = options.mode === "forms"
                        ? await flattenFormFields(source, signal)
                        : await flattenPdfPages(source, options, signal, (page, total) => setWorking(`${label} · page ${page} of ${total}`));
                    signal.throwIfAborted();
                    const detail = options.mode === "forms" ? `${flattened.count} ${flattened.count === 1 ? "form field" : "form fields"} flattened`
                        : `${flattened.pages} ${flattened.pages === 1 ? "page" : "pages"} flattened${flattened.reduced ? ` · ${flattened.reduced} oversized pages used lower resolution` : ""}`;
                    const result = { id: item.id, name: uniqueName(item.file.name, seen), blob: bytesToBlob(flattened.bytes), detail };
                    setResults((current) => [...current, result]);
                } catch (error) {
                    if (signal.aborted) break;
                    setErrors((current) => [...current, { id: item.id, name: item.file.name, detail: error instanceof Error ? error.message : "This PDF could not be flattened." }]);
                }
            }
            if (signal.aborted) setNotice("Flattening stopped. Completed files are still available.");
        } finally {
            job.current = null;
            setWorking("");
        }
    }

    async function zipFiles() {
        setZipping(true);
        try {
            const { default: JSZip } = await import("jszip");
            const zip = new JSZip();
            for (const result of results) zip.file(result.name, await result.blob.arrayBuffer());
            downloadBlob(await zip.generateAsync({ type: "blob" }), "flattened-pdfs.zip");
        } catch { setNotice("The ZIP could not be created. Download the files individually."); }
        finally { setZipping(false); }
    }

    return <section aria-label="Flatten PDF tool" className="space-y-4">
        <fieldset disabled={busy} className="min-w-0 space-y-4">
            {items.length < LIMIT && <FileDropzone onFiles={addFiles} compact={items.length > 0} reportRejected
                label={items.length ? "Add more PDFs" : "Click to select PDF files"} />}
            {items.length > 0 && <>
                <ul aria-label="Selected PDF files" className="max-h-52 divide-y divide-gray-100 overflow-auto rounded-xl border border-gray-200">
                    {items.map(({ id, file }) => <li key={id} className="flex items-center gap-3 px-3 py-2">
                        <FileText size={18} aria-hidden="true" className="shrink-0 text-red-700" />
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{file.name}</p><p className="text-xs text-gray-600">{formatBytes(file.size)}</p></div>
                        <button type="button" aria-label={`Remove ${file.name}`} className={button} onClick={() => {
                            setItems((current) => current.filter((item) => item.id !== id)); clearOutput();
                        }}><X size={16} aria-hidden="true" /></button>
                    </li>)}
                </ul>
                <p className="text-sm text-gray-600">{items.length} of {LIMIT} files selected.</p>
            </>}
            <div className="grid gap-3 sm:grid-cols-2">
                {([
                    ["forms", "Form fields only", "Merge filled fields into each page while keeping the original text selectable."],
                    ["pages", "Full-page flattening", "Render visible page content and annotations as one image per page."],
                ] as const).map(([value, label, detail]) => <label key={value}
                    className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${options.mode === value ? "border-red-600 bg-red-50" : "border-gray-200"}`}>
                    <input type="radio" name="flatten-mode" className="mt-1 size-4 shrink-0 accent-red-700" checked={options.mode === value} onChange={() => update({ mode: value })} />
                    <span><span className="block font-semibold text-gray-900">{label}</span><span className="mt-1 block text-sm text-gray-700">{detail}</span></span>
                </label>)}
            </div>
            {options.mode === "pages" && <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                <h2 className="font-bold text-gray-900">Full-page settings</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-semibold">Resolution<select className={input} value={options.dpi} onChange={(event) => update({ dpi: Number(event.target.value) as FlattenOptions["dpi"] })}>
                        {[120, 180, 240, 300].map((dpi) => <option key={dpi} value={dpi}>{dpi} DPI</option>)}
                    </select></label>
                    <label className="text-sm font-semibold">Image encoding<select className={input} value={options.format} onChange={(event) => update({ format: event.target.value as FlattenOptions["format"] })}>
                        <option value="png">Lossless PNG</option><option value="jpeg">JPEG compression</option>
                    </select></label>
                    <label className="text-sm font-semibold">PDF password (optional)<input className={input} autoComplete="off" type="password" value={options.password} onChange={(event) => update({ password: event.target.value })} /></label>
                    {options.format === "jpeg" && <label className="text-sm font-semibold">JPEG quality · {Math.round(options.quality * 100)}%
                        <input className="mt-3 block w-full accent-red-700" type="range" min={60} max={100} value={Math.round(options.quality * 100)} onChange={(event) => update({ quality: Number(event.target.value) / 100 })} />
                    </label>}
                </div>
                <p className="text-sm text-gray-700">This creates an image-only PDF with no selectable text or clickable links. Digital signature validation is lost. The password opens the source PDF, and the new copy has no password.</p>
            </div>}
            <button type="button" className={primary} disabled={!items.length} onClick={() => void flatten()}><Layers3 size={17} aria-hidden="true" /> Flatten PDF</button>
        </fieldset>
        {working && <div className="flex flex-wrap items-center gap-3 rounded-lg bg-gray-100 px-3 py-2">
            <p role="status" className="mr-auto text-sm font-semibold">{working}</p>
            <button type="button" className={button} onClick={() => job.current?.abort()}>Cancel</button>
        </div>}
        {notice && <p role="status" className="text-sm text-gray-700">{notice}</p>}
        {!!errors.length && <ul aria-label="Files that could not be flattened" className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            {errors.map(({ id, name, detail }) => <li key={id}><strong className="break-all">{name}</strong><p>{detail}</p></li>)}
        </ul>}
        {!!results.length && <section className="space-y-3 rounded-xl border border-gray-200 p-4" aria-label="Flattened files">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-gray-900">Flattened files</h2>
                {results.length > 1 && <button type="button" className={button} disabled={busy} onClick={() => void zipFiles()}>{zipping ? "Preparing ZIP…" : "Download all as ZIP"}</button>}
            </div>
            {results.map((result) => <div key={result.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-gray-50 p-3">
                <div className="mr-auto min-w-0">
                    <p className="break-all text-sm font-semibold">{result.name}</p>
                    <p className="text-sm text-gray-600">{result.detail} · {formatBytes(result.blob.size)}</p>
                </div>
                <button type="button" className={button} onClick={() => {
                    setPreviewUrl(""); setPreview(preview?.id === result.id ? undefined : result);
                }}>{preview?.id === result.id ? "Hide preview" : "Preview"}</button>
                <button type="button" className={primary} onClick={() => downloadBlob(result.blob, result.name)}><Download size={16} aria-hidden="true" /> Download PDF</button>
            </div>)}
            {preview && previewUrl && <iframe title={`Preview of ${preview.name}`} src={previewUrl} className="h-[65vh] w-full rounded-lg border border-gray-200 bg-white" />}
        </section>}
    </section>;
}
