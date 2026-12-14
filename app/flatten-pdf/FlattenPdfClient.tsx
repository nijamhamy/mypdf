"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Download, Eye, FileText, Layers3, Lock, ShieldCheck, Sparkles, Trash2, X } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { flattenFormFields, flattenPdfPages, type FlattenOptions } from "@/lib/flatten-pdf";
import { bytesToBlob, downloadBlob, formatBytes, uid } from "@/lib/pdf-utils";

const button =
    "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const input = "mt-1 block w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900";
const LIMIT = 20;

interface FileInspection {
    pages?: number;
    fields?: number;
    encrypted?: boolean;
}

type Item = { id: string; file: File; info?: FileInspection };
type Result = { id: string; name: string; blob: Blob; originalSize: number; detail: string };

const optionsStart: FlattenOptions = { mode: "forms", dpi: 180, format: "png", quality: 0.9, password: "" };

const PRESETS: { id: string; label: string; desc: string; patch: Partial<FlattenOptions> }[] = [
    {
        id: "forms",
        label: "Forms Only (Vector)",
        desc: "Locks form fields, keeps text selectable",
        patch: { mode: "forms" },
    },
    {
        id: "email",
        label: "Email / Portal Compact",
        desc: "Full-page · 180 DPI · JPEG 82%",
        patch: { mode: "pages", dpi: 180, format: "jpeg", quality: 0.82 },
    },
    {
        id: "archival",
        label: "Clean Archival",
        desc: "Full-page · 240 DPI · Lossless PNG",
        patch: { mode: "pages", dpi: 240, format: "png" },
    },
    {
        id: "print",
        label: "Print-Ready 300 DPI",
        desc: "Full-page · 300 DPI · Sharpest output",
        patch: { mode: "pages", dpi: 300, format: "png" },
    },
];

function uniqueName(file: string, names: Set<string>) {
    const base =
        file
            .replace(/\.pdf$/i, "")
            .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
            .trim()
            .slice(0, 140) || "document";
    let name = `${base}-flattened.pdf`;
    for (let suffix = 2; names.has(name.toLowerCase()); suffix++) name = `${base}-flattened-${suffix}.pdf`;
    names.add(name.toLowerCase());
    return name;
}

async function inspectPdfFile(file: File): Promise<FileInspection> {
    try {
        const { PDFDocument } = await import("pdf-lib");
        const buf = await file.arrayBuffer();
        const doc = await PDFDocument.load(buf, { ignoreEncryption: false });
        let fields = 0;
        try {
            fields = doc.getForm().getFields().length;
        } catch {
            fields = 0;
        }
        return { pages: doc.getPageCount(), fields, encrypted: false };
    } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (/encrypt/i.test(msg)) return { encrypted: true };
        return {};
    }
}

export default function FlattenPdfClient() {
    const [items, setItems] = useState<Item[]>([]);
    const [options, setOptions] = useState(optionsStart);
    const [results, setResults] = useState<Result[]>([]);
    const [errors, setErrors] = useState<{ id: string; name: string; detail: string }[]>([]);
    const [working, setWorking] = useState("");
    const [progress, setProgress] = useState<number>(0);
    const [zipping, setZipping] = useState(false);
    const [notice, setNotice] = useState("");
    const [preview, setPreview] = useState<Result>();
    const job = useRef<AbortController | null>(null);
    const busy = !!working || zipping;

    const previewUrl = useMemo(() => (preview ? URL.createObjectURL(preview.blob) : ""), [preview]);
    useEffect(() => {
        if (!previewUrl) return;
        return () => {
            URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);
    useEffect(() => () => job.current?.abort(), []);

    function clearOutput() {
        setResults([]);
        setErrors([]);
        setPreview(undefined);
        setProgress(0);
    }

    function addFiles(files: File[], rejected: number) {
        if (busy) return;
        const available = LIMIT - items.length;
        const added = files.slice(0, available).map((file) => ({ id: uid(), file }));
        if (added.length) {
            setItems((current) => [...current, ...added]);
            clearOutput();
            // Inspect PDFs asynchronously to show page & form field counts
            for (const item of added) {
                void inspectPdfFile(item.file).then((info) => {
                    setItems((curr) => curr.map((it) => (it.id === item.id ? { ...it, info } : it)));
                });
            }
        }
        setNotice(
            [
                rejected ? "Choose PDF files only." : "",
                files.length > available ? `A batch holds up to ${LIMIT} files.` : "",
            ]
                .filter(Boolean)
                .join(" ")
        );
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
                const label = `File ${index + 1} of ${items.length}: ${item.file.name}`;
                setWorking(label);
                setProgress(index / items.length);
                try {
                    const source = await item.file.arrayBuffer();
                    signal.throwIfAborted();
                    const flattened =
                        options.mode === "forms"
                            ? await flattenFormFields(source, signal)
                            : await flattenPdfPages(source, options, signal, (page, total) => {
                                  setWorking(`${label} · page ${page} of ${total}`);
                                  setProgress((index + page / Math.max(1, total)) / items.length);
                              });
                    signal.throwIfAborted();
                    const detail =
                        options.mode === "forms"
                            ? `${flattened.count} ${flattened.count === 1 ? "form field" : "form fields"} flattened`
                            : `${flattened.pages} ${flattened.pages === 1 ? "page" : "pages"} flattened (${options.dpi} DPI ${options.format.toUpperCase()})${
                                  flattened.reduced ? ` · ${flattened.reduced} oversized pages scaled` : ""
                              }`;
                    const result: Result = {
                        id: item.id,
                        name: uniqueName(item.file.name, seen),
                        blob: bytesToBlob(flattened.bytes),
                        originalSize: item.file.size,
                        detail,
                    };
                    setResults((current) => [...current, result]);
                } catch (error) {
                    if (signal.aborted) break;
                    setErrors((current) => [
                        ...current,
                        {
                            id: item.id,
                            name: item.file.name,
                            detail: error instanceof Error ? error.message : "This PDF could not be flattened.",
                        },
                    ]);
                }
            }
            setProgress(1);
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
        } catch {
            setNotice("The ZIP could not be created. Download the files individually.");
        } finally {
            setZipping(false);
        }
    }

    const totalDetectedFields = items.reduce((sum, it) => sum + (it.info?.fields ?? 0), 0);
    const inspectedCount = items.filter((it) => it.info?.pages !== undefined).length;

    return (
        <section aria-label="Flatten PDF tool" className="space-y-4">
            <fieldset disabled={busy} className="min-w-0 space-y-4">
                {items.length < LIMIT && (
                    <FileDropzone
                        onFiles={addFiles}
                        compact={items.length > 0}
                        reportRejected
                        label={items.length ? "Add more PDFs" : "Click or drop PDF files to flatten"}
                    />
                )}

                {items.length > 0 && (
                    <div className="rounded-xl border border-gray-200 bg-white">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-3.5 py-2 text-xs font-semibold text-gray-600">
                            <span>
                                {items.length} of {LIMIT} PDFs queued
                                {inspectedCount > 0 && (
                                    <> · <strong className="text-gray-900">{totalDetectedFields}</strong> interactive form field{totalDetectedFields === 1 ? "" : "s"} detected</>
                                )}
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setItems([]);
                                    clearOutput();
                                    setNotice("");
                                }}
                                className="inline-flex items-center gap-1 text-red-700 hover:underline"
                            >
                                <Trash2 size={13} aria-hidden="true" /> Clear all
                            </button>
                        </div>

                        <ul aria-label="Selected PDF files" className="max-h-56 divide-y divide-gray-100 overflow-auto">
                            {items.map(({ id, file, info }) => (
                                <li key={id} className="flex flex-wrap items-center gap-3 px-3.5 py-2.5">
                                    <FileText size={18} aria-hidden="true" className="shrink-0 text-red-700" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-gray-900">{file.name}</p>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                                            <span>{formatBytes(file.size)}</span>
                                            {info?.pages !== undefined && <span>· {info.pages} {info.pages === 1 ? "page" : "pages"}</span>}
                                            {info?.fields !== undefined && (
                                                <span
                                                    className={`rounded-full px-2 py-0.5 font-semibold ${
                                                        info.fields > 0
                                                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                                            : "bg-gray-100 text-gray-600"
                                                    }`}
                                                >
                                                    {info.fields > 0 ? `${info.fields} form fields` : "No AcroForm fields"}
                                                </span>
                                            )}
                                            {info?.encrypted && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-900">
                                                    <Lock size={11} aria-hidden="true" /> Password protected
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        aria-label={`Remove ${file.name}`}
                                        className={button}
                                        onClick={() => {
                                            setItems((current) => current.filter((item) => item.id !== id));
                                            clearOutput();
                                        }}
                                    >
                                        <X size={15} aria-hidden="true" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Smart Hint when no AcroForm fields detected */}
                {inspectedCount > 0 && totalDetectedFields === 0 && options.mode === "forms" && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
                        <span>
                            No interactive AcroForm fields were detected in these PDFs. To lock annotations, stamps, or layers, switch to <strong>Full-page flattening</strong>.
                        </span>
                        <button
                            type="button"
                            onClick={() => update({ mode: "pages" })}
                            className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-white hover:bg-amber-700"
                        >
                            Switch to Full-page
                        </button>
                    </div>
                )}

                {/* Quick Presets */}
                <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500">
                        <Sparkles size={13} aria-hidden="true" /> Quick Presets
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {PRESETS.map((preset) => {
                            const active =
                                options.mode === preset.patch.mode &&
                                (preset.patch.mode === "forms" ||
                                    (options.dpi === preset.patch.dpi && options.format === preset.patch.format));
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => update(preset.patch)}
                                    className={`rounded-xl border p-3 text-left transition ${
                                        active
                                            ? "border-red-600 bg-red-50 ring-1 ring-red-600"
                                            : "border-gray-200 bg-white hover:border-red-300"
                                    }`}
                                >
                                    <span className="block text-sm font-bold text-gray-900">{preset.label}</span>
                                    <span className="mt-0.5 block text-xs text-gray-600">{preset.desc}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mode Selector */}
                <div className="grid gap-3 sm:grid-cols-2">
                    {(
                        [
                            [
                                "forms",
                                "Form fields only (Selectable text)",
                                "Bakes filled form fields into the page while keeping vector fonts, links, and text search intact.",
                            ],
                            [
                                "pages",
                                "Full-page flattening (Lock everything)",
                                "Renders every page, annotation, signature, and layer into a single tamper-resistant image layer.",
                            ],
                        ] as const
                    ).map(([value, label, detail]) => (
                        <label
                            key={value}
                            className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${
                                options.mode === value ? "border-red-600 bg-red-50" : "border-gray-200 bg-white"
                            }`}
                        >
                            <input
                                type="radio"
                                name="flatten-mode"
                                className="mt-1 size-4 shrink-0 accent-red-700"
                                checked={options.mode === value}
                                onChange={() => update({ mode: value })}
                            />
                            <span>
                                <span className="block font-semibold text-gray-900">{label}</span>
                                <span className="mt-1 block text-sm text-gray-700">{detail}</span>
                            </span>
                        </label>
                    ))}
                </div>

                {options.mode === "pages" && (
                    <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <h2 className="font-bold text-gray-900">Full-page flattening settings</h2>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="text-sm font-semibold">
                                Resolution
                                <select
                                    className={input}
                                    value={options.dpi}
                                    onChange={(event) => update({ dpi: Number(event.target.value) as FlattenOptions["dpi"] })}
                                >
                                    {[120, 180, 240, 300].map((dpi) => (
                                        <option key={dpi} value={dpi}>
                                            {dpi} DPI {dpi === 300 ? "(Print quality)" : dpi === 180 ? "(Balanced)" : dpi === 120 ? "(Smallest)" : "(High)"}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="text-sm font-semibold">
                                Image encoding
                                <select
                                    className={input}
                                    value={options.format}
                                    onChange={(event) => update({ format: event.target.value as FlattenOptions["format"] })}
                                >
                                    <option value="png">Lossless PNG (Sharpest text)</option>
                                    <option value="jpeg">JPEG compression (Smaller file)</option>
                                </select>
                            </label>
                            <label className="text-sm font-semibold">
                                PDF password (optional)
                                <input
                                    className={input}
                                    autoComplete="off"
                                    type="password"
                                    placeholder="Only if source PDF is locked"
                                    value={options.password}
                                    onChange={(event) => update({ password: event.target.value })}
                                />
                            </label>
                            {options.format === "jpeg" && (
                                <label className="text-sm font-semibold">
                                    JPEG quality · {Math.round(options.quality * 100)}%
                                    <input
                                        className="mt-3 block w-full accent-red-700"
                                        type="range"
                                        min={60}
                                        max={100}
                                        value={Math.round(options.quality * 100)}
                                        onChange={(event) => update({ quality: Number(event.target.value) / 100 })}
                                    />
                                </label>
                            )}
                        </div>
                        <p className="flex items-start gap-2 text-xs text-gray-700">
                            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
                            Full-page mode creates an image-only PDF with no editable layers or clickable links. Files never leave your browser.
                        </p>
                    </div>
                )}

                <button type="button" className={primary} disabled={!items.length} onClick={() => void flatten()}>
                    <Layers3 size={17} aria-hidden="true" /> Flatten {items.length > 1 ? `${items.length} PDFs` : "PDF"}
                </button>
            </fieldset>

            {working && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                    <div className="min-w-0 flex-1">
                        <p role="status" className="text-sm font-semibold text-blue-950">
                            {working}
                        </p>
                        <progress className="mt-1.5 h-2 w-full accent-red-700" value={progress} max={1} />
                    </div>
                    <button type="button" className={button} onClick={() => job.current?.abort()}>
                        Cancel
                    </button>
                </div>
            )}

            {notice && (
                <p role="status" className="text-sm font-medium text-gray-800">
                    {notice}
                </p>
            )}

            {!!errors.length && (
                <ul
                    aria-label="Files that could not be flattened"
                    className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
                >
                    {errors.map(({ id, name, detail }) => (
                        <li key={id}>
                            <strong className="break-all">{name}</strong>
                            <p>{detail}</p>
                        </li>
                    ))}
                </ul>
            )}

            {!!results.length && (
                <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs" aria-label="Flattened files">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 size={18} className="text-emerald-700" aria-hidden="true" />
                            <h2 className="font-bold text-gray-900">
                                Flattened files ({results.length})
                            </h2>
                        </div>
                        {results.length > 1 && (
                            <button type="button" className={primary} disabled={busy} onClick={() => void zipFiles()}>
                                <Download size={15} aria-hidden="true" /> {zipping ? "Preparing ZIP…" : "Download all as ZIP"}
                            </button>
                        )}
                    </div>

                    {results.map((result) => {
                        const deltaPct = Math.round(((result.blob.size - result.originalSize) / Math.max(1, result.originalSize)) * 100);
                        return (
                            <div key={result.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 p-3">
                                <div className="mr-auto min-w-0">
                                    <p className="break-all text-sm font-semibold text-gray-900">{result.name}</p>
                                    <p className="mt-0.5 text-xs text-gray-600">
                                        {result.detail} · {formatBytes(result.originalSize)} →{" "}
                                        <strong className="text-gray-900">{formatBytes(result.blob.size)}</strong>{" "}
                                        <span className={deltaPct <= 0 ? "font-semibold text-emerald-700" : "text-gray-600"}>
                                            ({deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`})
                                        </span>
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className={button}
                                    onClick={() => {
                                        setPreview(preview?.id === result.id ? undefined : result);
                                    }}
                                >
                                    <Eye size={15} aria-hidden="true" /> {preview?.id === result.id ? "Hide" : "Preview"}
                                </button>
                                <button
                                    type="button"
                                    className={primary}
                                    onClick={() => downloadBlob(result.blob, result.name)}
                                >
                                    <Download size={15} aria-hidden="true" /> Download PDF
                                </button>
                            </div>
                        );
                    })}

                    {preview && previewUrl && (
                        <iframe
                            title={`Preview of ${preview.name}`}
                            src={previewUrl}
                            className="h-[65vh] w-full rounded-lg border border-gray-200 bg-white"
                        />
                    )}
                </section>
            )}
        </section>
    );
}
