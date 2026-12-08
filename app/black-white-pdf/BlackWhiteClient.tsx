"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    BookOpen,
    ChevronLeft,
    ChevronRight,
    Contrast,
    Download,
    Eye,
    FileArchive,
    FileText,
    Image as ImageIcon,
    RotateCcw,
    SlidersHorizontal,
    Sparkles,
    Trash2,
    X,
} from "lucide-react";
import { PDFDocument } from "pdf-lib";
import FileDropzone from "@/components/pdf/FileDropzone";
import {
    addProcessedPage,
    canvasToBlob,
    convertImageFile,
    convertPdfRaster,
    convertPdfVector,
    DEFAULT_BW_OPTIONS,
    drawProcessed,
    loadImagePixels,
    openPdf,
    processPixels,
    renderPdfPage,
    type BwDpi,
    type BwMode,
    type BwOptions,
    type RenderedPage,
} from "@/lib/black-white";
import { bytesToBlob, downloadBlob, formatBytes, parsePageRange, uid } from "@/lib/pdf-utils";

const ACCEPT = "application/pdf,.pdf,image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif";
const LIMIT = 60;

const btn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed";
const primaryBtn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed";
const inputCls = "mt-1 block w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900 focus:border-red-600 focus:outline-none";

type QueueItem = {
    id: string;
    file: File;
    kind: "pdf" | "image";
};

type OutputResult = {
    id: string;
    name: string;
    kind: "pdf" | "image";
    blob: Blob;
    originalSize: number;
    detail: string;
};

type PresetId = "book" | "text" | "photo" | "vector";

const PRESETS: { id: PresetId; label: string; hint: string; patch: Partial<BwOptions> }[] = [
    {
        id: "book",
        label: "Book & Textbook",
        hint: "Crisp 1-bit text + photo halftone + clean paper",
        patch: { mode: "bw", dpi: 300, darkness: 0, cleanBackground: true, photos: true, despeckle: true },
    },
    {
        id: "text",
        label: "Pure Text Only",
        hint: "Maximum text sharpness, no background or shading",
        patch: { mode: "bw", dpi: 300, darkness: 6, cleanBackground: true, photos: false, despeckle: true },
    },
    {
        id: "photo",
        label: "Illustrated / Grayscale",
        hint: "Smooth gray tones with whitened paper",
        patch: { mode: "gray", dpi: 300, darkness: 0, cleanBackground: true, contrast: 35, grayFormat: "jpeg", quality: 0.85 },
    },
    {
        id: "vector",
        label: "Fast Vector Gray",
        hint: "Instant PDF grayscale keeping selectable text",
        patch: { mode: "vector" },
    },
];

function isPdfFile(file: File) {
    return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function cleanBaseName(fileName: string) {
    return fileName
        .replace(/\.[^.]+$/, "")
        .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
        .trim()
        .slice(0, 140) || "document";
}

function uniqueOutputName(base: string, ext: string, seen: Set<string>) {
    let name = `${base}-bw.${ext}`;
    for (let suffix = 2; seen.has(name.toLowerCase()); suffix++) {
        name = `${base}-bw-${suffix}.${ext}`;
    }
    seen.add(name.toLowerCase());
    return name;
}

export default function BlackWhiteClient() {
    const [items, setItems] = useState<QueueItem[]>([]);
    const [options, setOptions] = useState<BwOptions>(DEFAULT_BW_OPTIONS);
    const [activePreset, setActivePreset] = useState<PresetId | "custom">("book");
    const [imageOutput, setImageOutput] = useState<"images" | "pdf">("images");
    const [pageRange, setPageRange] = useState("");
    const [showAdvanced, setShowAdvanced] = useState(false);

    // Live preview state
    const [previewItemId, setPreviewItemId] = useState<string>("");
    const [previewPage, setPreviewPage] = useState(1);
    const [previewTotalPages, setPreviewTotalPages] = useState(1);
    const [previewMode, setPreviewMode] = useState<"split" | "bw" | "original">("split");
    const [splitPos, setSplitPos] = useState(50);
    const [previewBusy, setPreviewBusy] = useState(false);
    const [previewError, setPreviewError] = useState("");
    const [origUrl, setOrigUrl] = useState("");
    const [bwUrl, setBwUrl] = useState("");
    const [cachedSource, setCachedSource] = useState<{ key: string; page: RenderedPage } | null>(null);

    // Conversion state
    const [working, setWorking] = useState<{ label: string; current: number; total: number } | null>(null);
    const [zipping, setZipping] = useState(false);
    const [notice, setNotice] = useState("");
    const [results, setResults] = useState<OutputResult[]>([]);
    const [errors, setErrors] = useState<{ id: string; name: string; detail: string }[]>([]);
    const [openResult, setOpenResult] = useState<OutputResult | null>(null);

    const jobRef = useRef<AbortController | null>(null);
    const pdfSessionRef = useRef<{ fileKey: string; pdfjs: Awaited<ReturnType<typeof openPdf>>["pdfjs"]; pdf: Awaited<ReturnType<typeof openPdf>>["pdf"]; destroy: () => Promise<void> } | null>(null);
    const busy = !!working || zipping;

    const pdfCount = useMemo(() => items.filter((i) => i.kind === "pdf").length, [items]);
    const imageCount = useMemo(() => items.filter((i) => i.kind === "image").length, [items]);
    const previewItem = useMemo(() => items.find((i) => i.id === previewItemId) ?? items[0] ?? null, [items, previewItemId]);
    const openResultUrl = useMemo(() => (openResult ? URL.createObjectURL(openResult.blob) : ""), [openResult]);

    // Clean up URLs and background jobs on unmount
    useEffect(() => {
        return () => {
            jobRef.current?.abort();
            void pdfSessionRef.current?.destroy();
        };
    }, []);

    useEffect(() => {
        if (!openResultUrl) return;
        return () => URL.revokeObjectURL(openResultUrl);
    }, [openResultUrl]);

    // Render source page/image for live preview (cached per item + page + password)
    useEffect(() => {
        if (!previewItem) return;
        let cancelled = false;
        const previewDpi = 150;
        const sourceKey = `${previewItem.id}:${previewPage}:${options.password}`;

        async function loadSource() {
            setPreviewBusy(true);
            setPreviewError("");
            const canvas = document.createElement("canvas");
            try {
                let rendered: RenderedPage;
                if (previewItem!.kind === "pdf") {
                    const fileKey = `${previewItem!.id}:${options.password}`;
                    let session = pdfSessionRef.current;
                    if (!session || session.fileKey !== fileKey) {
                        if (session) await session.destroy();
                        const buf = await previewItem!.file.arrayBuffer();
                        if (cancelled) return;
                        const opened = await openPdf(buf, options.password);
                        if (cancelled) {
                            await opened.destroy();
                            return;
                        }
                        session = { fileKey, ...opened };
                        pdfSessionRef.current = session;
                    }
                    const total = session.pdf.numPages;
                    const clampedPage = Math.max(1, Math.min(previewPage, total));
                    if (cancelled) return;
                    setPreviewTotalPages(total);
                    if (clampedPage !== previewPage) setPreviewPage(clampedPage);
                    rendered = await renderPdfPage(session.pdfjs, session.pdf, clampedPage, previewDpi, canvas);
                } else {
                    setPreviewTotalPages(1);
                    rendered = await loadImagePixels(previewItem!.file, "gray", canvas);
                    // Scale down huge images for snappy preview
                    if (Math.max(rendered.width, rendered.height) > 1600) {
                        const factor = 1600 / Math.max(rendered.width, rendered.height);
                        const w = Math.max(1, Math.round(rendered.width * factor));
                        const h = Math.max(1, Math.round(rendered.height * factor));
                        const small = document.createElement("canvas");
                        small.width = w;
                        small.height = h;
                        const sctx = small.getContext("2d", { willReadFrequently: true, alpha: false });
                        if (sctx) {
                            sctx.drawImage(canvas, 0, 0, w, h);
                            rendered = {
                                ...rendered,
                                data: sctx.getImageData(0, 0, w, h),
                                width: w,
                                height: h,
                                dpi: rendered.dpi * factor,
                            };
                            canvas.width = w;
                            canvas.height = h;
                            canvas.getContext("2d")?.drawImage(small, 0, 0);
                        }
                    }
                }
                if (cancelled) return;
                const origBlob = await canvasToBlob(canvas, "image/jpeg", 0.88);
                if (cancelled) return;
                const nextOrigUrl = URL.createObjectURL(origBlob);
                setOrigUrl((prev) => {
                    if (prev) URL.revokeObjectURL(prev);
                    return nextOrigUrl;
                });
                setCachedSource({ key: sourceKey, page: rendered });
            } catch (err) {
                if (!cancelled) {
                    setCachedSource(null);
                    setPreviewError(err instanceof Error ? err.message : "Could not render preview for this file.");
                }
            } finally {
                canvas.width = canvas.height = 1;
                if (!cancelled) setPreviewBusy(false);
            }
        }

        void loadSource();
        return () => {
            cancelled = true;
        };
    }, [previewItem, previewPage, options.password]);

    // Apply B&W filter to cached preview source whenever settings change
    useEffect(() => {
        if (!cachedSource) return;
        let cancelled = false;
        const timer = setTimeout(async () => {
            const canvas = document.createElement("canvas");
            try {
                const { page } = cachedSource;
                const previewOptions: BwOptions = options.mode === "vector" && previewItem?.kind === "image"
                    ? { ...options, mode: "gray" }
                    : options;
                const processed = processPixels(page.data.data, page.width, page.height, page.dpi, previewOptions);
                drawProcessed(processed, canvas);
                const blob = await canvasToBlob(canvas, "image/png");
                if (cancelled) return;
                const nextUrl = URL.createObjectURL(blob);
                setBwUrl((prev) => {
                    if (prev) URL.revokeObjectURL(prev);
                    return nextUrl;
                });
            } catch {
                // ignore preview filter errors
            } finally {
                canvas.width = canvas.height = 1;
            }
        }, 60);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [cachedSource, options, previewItem?.kind]);

    function clearOutputs() {
        setResults([]);
        setErrors([]);
        setOpenResult(null);
    }

    function addFiles(files: File[], rejected: number) {
        if (busy) return;
        const available = LIMIT - items.length;
        const added: QueueItem[] = files.slice(0, available).map((file) => ({
            id: uid(),
            file,
            kind: isPdfFile(file) ? "pdf" : "image",
        }));
        if (added.length) {
            setItems((prev) => [...prev, ...added]);
            clearOutputs();
        }
        const notes = [
            rejected ? `${rejected} unsupported ${rejected === 1 ? "file was" : "files were"} skipped. Use PDF, JPG, PNG or WebP.` : "",
            files.length > available ? `Up to ${LIMIT} files can be added in one batch.` : "",
        ].filter(Boolean);
        setNotice(notes.join(" "));
    }

    function resetPreviewState() {
        setPreviewItemId("");
        setPreviewPage(1);
        setPreviewTotalPages(1);
        setCachedSource(null);
        setOrigUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return "";
        });
        setBwUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return "";
        });
        setPreviewError("");
    }

    function removeItem(id: string) {
        if (busy) return;
        setItems((prev) => {
            const next = prev.filter((item) => item.id !== id);
            if (!next.length) resetPreviewState();
            else if (previewItem?.id === id) {
                setPreviewItemId(next[0].id);
                setPreviewPage(1);
            }
            return next;
        });
        clearOutputs();
    }

    function updateOptions(patch: Partial<BwOptions>, preset: PresetId | "custom" = "custom") {
        setOptions((prev) => ({ ...prev, ...patch }));
        setActivePreset(preset);
        clearOutputs();
        setNotice("");
    }

    function applyPreset(preset: typeof PRESETS[number]) {
        updateOptions(preset.patch, preset.id);
    }

    async function runConversion() {
        if (!items.length || jobRef.current) return;
        const controller = new AbortController();
        jobRef.current = controller;
        const { signal } = controller;
        const seen = new Set<string>();
        clearOutputs();
        setNotice("");

        const pdfItems = items.filter((i) => i.kind === "pdf");
        const imageItems = items.filter((i) => i.kind === "image");

        try {
            // 1) Process PDFs
            for (const [idx, item] of pdfItems.entries()) {
                if (signal.aborted) break;
                const fileTag = pdfItems.length > 1 ? `PDF ${idx + 1} of ${pdfItems.length}` : item.file.name;
                setWorking({ label: `Opening ${fileTag}…`, current: 0, total: 1 });
                try {
                    const source = await item.file.arrayBuffer();
                    signal.throwIfAborted();

                    let targetPages: number[] | undefined;
                    if (pdfItems.length === 1 && pageRange.trim() && options.mode !== "vector") {
                        const opened = await openPdf(source, options.password);
                        const total = opened.pdf.numPages;
                        await opened.destroy();
                        const parsed = parsePageRange(pageRange, total);
                        if (!parsed) throw new Error(`Invalid page range "${pageRange}". Example: 1-20, 45, 50-60`);
                        targetPages = parsed.map((i) => i + 1);
                    }

                    const converted = options.mode === "vector"
                        ? await convertPdfVector(source, signal, (page, total) =>
                            setWorking({ label: `${fileTag} · Page ${page} of ${total}`, current: page, total }),
                        )
                        : await convertPdfRaster(
                            source,
                            options,
                            signal,
                            (page, total) => setWorking({ label: `${fileTag} · Page ${page} of ${total}`, current: page, total }),
                            targetPages,
                        );

                    signal.throwIfAborted();
                    const modeLabel = options.mode === "bw"
                        ? `1-bit B&W · ${options.dpi} DPI`
                        : options.mode === "gray"
                            ? `Grayscale · ${options.dpi} DPI`
                            : "Vector Grayscale";
                    const detail = `${converted.pages} ${converted.pages === 1 ? "page" : "pages"} · ${modeLabel}${converted.reduced ? ` · ${converted.reduced} oversized ${converted.reduced === 1 ? "page" : "pages"} auto-scaled` : ""}`;
                    const outName = uniqueOutputName(cleanBaseName(item.file.name), "pdf", seen);
                    setResults((prev) => [
                        ...prev,
                        {
                            id: item.id,
                            name: outName,
                            kind: "pdf",
                            blob: bytesToBlob(converted.bytes),
                            originalSize: item.file.size,
                            detail,
                        },
                    ]);
                } catch (err) {
                    if (signal.aborted) break;
                    setErrors((prev) => [
                        ...prev,
                        { id: item.id, name: item.file.name, detail: err instanceof Error ? err.message : "Could not convert this PDF." },
                    ]);
                }
            }

            // 2) Process Images
            if (imageItems.length > 0 && !signal.aborted) {
                const canvas = document.createElement("canvas");
                try {
                    if (imageOutput === "pdf") {
                        const doc = await PDFDocument.create();
                        doc.setProducer("mypdf.site Black & White");
                        doc.setCreator("mypdf.site");
                        let totalOrig = 0;
                        let added = 0;
                        for (const [idx, item] of imageItems.entries()) {
                            if (signal.aborted) break;
                            setWorking({ label: `Image ${idx + 1} of ${imageItems.length}`, current: idx + 1, total: imageItems.length });
                            try {
                                const res = await convertImageFile(item.file, options, canvas);
                                const jpegBytes = res.processed.kind === "gray" && options.grayFormat === "jpeg"
                                    ? await res.blob.arrayBuffer()
                                    : undefined;
                                await addProcessedPage(doc, res.processed, res.page.pageWidth, res.page.pageHeight, jpegBytes);
                                totalOrig += item.file.size;
                                added++;
                            } catch (err) {
                                if (signal.aborted) break;
                                setErrors((prev) => [
                                    ...prev,
                                    { id: item.id, name: item.file.name, detail: err instanceof Error ? err.message : "Could not convert this image." },
                                ]);
                            }
                        }
                        if (added > 0 && !signal.aborted) {
                            const pdfBytes = await doc.save({ objectsPerTick: 20 });
                            const base = imageItems.length === 1 ? cleanBaseName(imageItems[0].file.name) : "images-book";
                            setResults((prev) => [
                                ...prev,
                                {
                                    id: uid(),
                                    name: uniqueOutputName(base, "pdf", seen),
                                    kind: "pdf",
                                    blob: bytesToBlob(pdfBytes),
                                    originalSize: totalOrig,
                                    detail: `${added} ${added === 1 ? "image" : "images"} combined · ${options.mode === "bw" ? "1-bit B&W" : "Enhanced Grayscale"}`,
                                },
                            ]);
                        }
                    } else {
                        for (const [idx, item] of imageItems.entries()) {
                            if (signal.aborted) break;
                            setWorking({ label: `Image ${idx + 1} of ${imageItems.length}`, current: idx + 1, total: imageItems.length });
                            try {
                                const res = await convertImageFile(item.file, options, canvas);
                                const outName = uniqueOutputName(cleanBaseName(item.file.name), res.ext, seen);
                                setResults((prev) => [
                                    ...prev,
                                    {
                                        id: item.id,
                                        name: outName,
                                        kind: "image",
                                        blob: res.blob,
                                        originalSize: item.file.size,
                                        detail: `${res.page.width} × ${res.page.height} px · ${res.processed.kind === "bw" ? "Clean 1-bit B&W" : "Enhanced Grayscale"}`,
                                    },
                                ]);
                            } catch (err) {
                                if (signal.aborted) break;
                                setErrors((prev) => [
                                    ...prev,
                                    { id: item.id, name: item.file.name, detail: err instanceof Error ? err.message : "Could not convert this image." },
                                ]);
                            }
                        }
                    }
                } finally {
                    canvas.width = canvas.height = 1;
                }
            }

            if (signal.aborted) {
                setNotice("Conversion cancelled. Any files finished before stopping are ready below.");
            }
        } finally {
            jobRef.current = null;
            setWorking(null);
        }
    }

    async function downloadAllZip() {
        if (results.length < 2) return;
        setZipping(true);
        try {
            const { default: JSZip } = await import("jszip");
            const zip = new JSZip();
            for (const res of results) {
                zip.file(res.name, await res.blob.arrayBuffer());
            }
            const blob = await zip.generateAsync({ type: "blob" });
            downloadBlob(blob, "black-and-white-files.zip");
        } catch {
            setNotice("Could not build the ZIP file. Download each file individually below.");
        } finally {
            setZipping(false);
        }
    }

    const percent = working && working.total > 0 ? Math.min(100, Math.round((working.current / working.total) * 100)) : 0;

    return (
        <section aria-label="Black and White PDF and Image Converter" className="space-y-6">
            <fieldset disabled={busy} className="min-w-0 space-y-6">
                {/* 1. Upload Zone */}
                {items.length < LIMIT && (
                    <FileDropzone
                        onFiles={addFiles}
                        accept={ACCEPT}
                        compact={items.length > 0}
                        reportRejected
                        label={items.length ? "Add more PDFs or images" : "Select color PDF books or images"}
                        hint="Supports large 150+ page PDFs and JPG, PNG, WebP, BMP, AVIF — processed privately on your device"
                    />
                )}

                {/* Uploaded File Queue */}
                {items.length > 0 && (
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <p className="font-semibold text-gray-800">
                                {items.length} {items.length === 1 ? "file" : "files"} ready
                                {pdfCount > 0 && imageCount > 0 ? ` (${pdfCount} PDF, ${imageCount} images)` : ""}
                            </p>
                            <button
                                type="button"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-red-700 cursor-pointer"
                                onClick={() => {
                                    setItems([]);
                                    resetPreviewState();
                                    clearOutputs();
                                    setNotice("");
                                }}
                            >
                                <Trash2 size={14} aria-hidden="true" /> Clear all
                            </button>
                        </div>
                        <ul aria-label="Selected files" className="max-h-48 divide-y divide-gray-100 overflow-auto rounded-xl border border-gray-200 bg-white">
                            {items.map((item) => {
                                const isSelected = previewItem?.id === item.id;
                                return (
                                    <li key={item.id} className={`flex items-center gap-3 px-3 py-2 ${isSelected ? "bg-red-50/60" : ""}`}>
                                        {item.kind === "pdf" ? (
                                            <FileText size={18} aria-hidden="true" className="shrink-0 text-red-700" />
                                        ) : (
                                            <ImageIcon size={18} aria-hidden="true" className="shrink-0 text-blue-700" />
                                        )}
                                        <button
                                            type="button"
                                            className="min-w-0 flex-1 text-left cursor-pointer"
                                            onClick={() => {
                                                setPreviewItemId(item.id);
                                                setPreviewPage(1);
                                            }}
                                        >
                                            <p className="truncate text-sm font-semibold text-gray-900">{item.file.name}</p>
                                            <p className="text-xs text-gray-600">
                                                {item.kind === "pdf" ? "PDF Document" : "Image"} · {formatBytes(item.file.size)}
                                                {isSelected ? " · Previewing" : ""}
                                            </p>
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${item.file.name}`}
                                            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-red-700 cursor-pointer"
                                            onClick={() => removeItem(item.id)}
                                        >
                                            <X size={16} aria-hidden="true" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}

                {/* 2. Quick Presets */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
                        <Sparkles size={16} aria-hidden="true" className="text-red-700" />
                        <span>Quick Presets</span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {PRESETS.map((preset) => {
                            const active = activePreset === preset.id;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => applyPreset(preset)}
                                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                                        active
                                            ? "border-red-600 bg-red-50 ring-1 ring-red-600"
                                            : "border-gray-200 bg-white hover:border-gray-300"
                                    }`}
                                >
                                    <span className="block text-sm font-bold text-gray-900">{preset.label}</span>
                                    <span className="mt-0.5 block text-xs leading-snug text-gray-600">{preset.hint}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* 3. Conversion Mode */}
                <div className="grid gap-3 md:grid-cols-3">
                    {([
                        [
                            "bw",
                            "Clean Black & White (1-bit)",
                            "Razor-sharp pure black text on pure white paper. Removes colored backgrounds and halftones photos. Smallest print-ready book PDF.",
                        ],
                        [
                            "gray",
                            "Enhanced Grayscale",
                            "Smooth monochrome shading with paper whitening and contrast boost. Ideal for photo-heavy books, charts and scanned pages.",
                        ],
                        [
                            "vector",
                            "Vector Grayscale (Instant)",
                            "Converts PDF colors to grayscale without rasterizing text. Text stays selectable and ultra-fast even for 200+ pages.",
                        ],
                    ] as const).map(([value, title, desc]) => (
                        <label
                            key={value}
                            className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                                options.mode === value ? "border-red-600 bg-red-50/70" : "border-gray-200 bg-white hover:border-gray-300"
                            }`}
                        >
                            <input
                                type="radio"
                                name="bw-mode"
                                className="mt-1 size-4 shrink-0 accent-red-700"
                                checked={options.mode === value}
                                onChange={() => updateOptions({ mode: value as BwMode })}
                            />
                            <span>
                                <span className="block text-sm font-bold text-gray-900">{title}</span>
                                <span className="mt-1 block text-xs leading-relaxed text-gray-700">{desc}</span>
                            </span>
                        </label>
                    ))}
                </div>

                {/* 4. Quality & Fine-Tuning Panel */}
                {options.mode !== "vector" && (
                    <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-bold text-gray-900">
                                <SlidersHorizontal size={16} aria-hidden="true" className="text-red-700" />
                                <span>Quality &amp; Text Clarity Controls</span>
                            </div>
                            <button
                                type="button"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-red-700 cursor-pointer"
                                onClick={() => {
                                    setOptions(DEFAULT_BW_OPTIONS);
                                    setActivePreset("book");
                                    clearOutputs();
                                }}
                            >
                                <RotateCcw size={13} aria-hidden="true" /> Reset defaults
                            </button>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {/* DPI */}
                            <label className="text-sm font-semibold text-gray-800">
                                Print Resolution (DPI)
                                <select
                                    className={inputCls}
                                    value={options.dpi}
                                    onChange={(e) => updateOptions({ dpi: Number(e.target.value) as BwDpi })}
                                >
                                    <option value={200}>200 DPI — Fast &amp; compact (150+ pages)</option>
                                    <option value={300}>300 DPI — Print standard (Recommended)</option>
                                    <option value={400}>400 DPI — Extra-sharp small text</option>
                                    <option value={600}>600 DPI — Archival ultra-high</option>
                                </select>
                            </label>

                            {/* Darkness / Ink weight */}
                            <label className="text-sm font-semibold text-gray-800">
                                Ink Darkness · {options.darkness > 0 ? `+${options.darkness}` : options.darkness}
                                <input
                                    type="range"
                                    min={-40}
                                    max={40}
                                    step={2}
                                    value={options.darkness}
                                    onChange={(e) => updateOptions({ darkness: Number(e.target.value) })}
                                    className="mt-3 block w-full accent-red-700"
                                />
                                <span className="mt-1 flex justify-between text-xs font-normal text-gray-500">
                                    <span>Lighter / thinner</span>
                                    <span>Darker / bolder text</span>
                                </span>
                            </label>

                            {/* Contrast (Gray mode) */}
                            {options.mode === "gray" && (
                                <label className="text-sm font-semibold text-gray-800">
                                    Contrast Boost · {options.contrast}%
                                    <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        step={5}
                                        value={options.contrast}
                                        onChange={(e) => updateOptions({ contrast: Number(e.target.value) })}
                                        className="mt-3 block w-full accent-red-700"
                                    />
                                    <span className="mt-1 flex justify-between text-xs font-normal text-gray-500">
                                        <span>Natural</span>
                                        <span>High contrast</span>
                                    </span>
                                </label>
                            )}
                        </div>

                        {/* Smart Cleanup Toggles */}
                        <div className="grid gap-3 sm:grid-cols-3">
                            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-gray-200 bg-white p-3">
                                <input
                                    type="checkbox"
                                    className="mt-0.5 size-4 shrink-0 accent-red-700"
                                    checked={options.cleanBackground}
                                    onChange={(e) => updateOptions({ cleanBackground: e.target.checked })}
                                />
                                <span className="text-xs leading-snug">
                                    <strong className="block text-sm text-gray-900">Remove colored backgrounds</strong>
                                    Turns tinted boxes, yellow highlights &amp; shadows into clean white paper.
                                </span>
                            </label>

                            {options.mode === "bw" && (
                                <>
                                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-gray-200 bg-white p-3">
                                        <input
                                            type="checkbox"
                                            className="mt-0.5 size-4 shrink-0 accent-red-700"
                                            checked={options.photos}
                                            onChange={(e) => updateOptions({ photos: e.target.checked })}
                                        />
                                        <span className="text-xs leading-snug">
                                            <strong className="block text-sm text-gray-900">Preserve photos (halftone)</strong>
                                            Auto-detects images &amp; illustrations so they stay clear instead of solid black.
                                        </span>
                                    </label>

                                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-gray-200 bg-white p-3">
                                        <input
                                            type="checkbox"
                                            className="mt-0.5 size-4 shrink-0 accent-red-700"
                                            checked={options.despeckle}
                                            onChange={(e) => updateOptions({ despeckle: e.target.checked })}
                                        />
                                        <span className="text-xs leading-snug">
                                            <strong className="block text-sm text-gray-900">Despeckle &amp; clean dots</strong>
                                            Removes tiny scanner specks and fills pin-holes inside letters.
                                        </span>
                                    </label>
                                </>
                            )}
                        </div>

                        {/* Collapsible Extra Settings */}
                        <div>
                            <button
                                type="button"
                                className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                                onClick={() => setShowAdvanced((v) => !v)}
                            >
                                {showAdvanced ? "Hide extra options" : "More options (page range, password, image encoding)"}
                            </button>

                            {showAdvanced && (
                                <div className="mt-3 grid gap-3 border-t border-gray-200 pt-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {pdfCount === 1 && (
                                        <label className="text-sm font-semibold text-gray-800">
                                            Page range (optional)
                                            <input
                                                type="text"
                                                placeholder="All pages (e.g. 1-20, 45, 50-60)"
                                                value={pageRange}
                                                onChange={(e) => {
                                                    setPageRange(e.target.value);
                                                    clearOutputs();
                                                }}
                                                className={inputCls}
                                            />
                                        </label>
                                    )}

                                    <label className="text-sm font-semibold text-gray-800">
                                        PDF password (if locked)
                                        <input
                                            type="password"
                                            autoComplete="off"
                                            placeholder="Optional"
                                            value={options.password}
                                            onChange={(e) => updateOptions({ password: e.target.value })}
                                            className={inputCls}
                                        />
                                    </label>

                                    {options.mode === "gray" && (
                                        <>
                                            <label className="text-sm font-semibold text-gray-800">
                                                Grayscale encoding
                                                <select
                                                    className={inputCls}
                                                    value={options.grayFormat}
                                                    onChange={(e) => updateOptions({ grayFormat: e.target.value as "jpeg" | "lossless" })}
                                                >
                                                    <option value="jpeg">Compact JPEG (smaller file)</option>
                                                    <option value="lossless">Lossless 8-bit Gray (largest)</option>
                                                </select>
                                            </label>
                                            {options.grayFormat === "jpeg" && (
                                                <label className="text-sm font-semibold text-gray-800">
                                                    JPEG Quality · {Math.round(options.quality * 100)}%
                                                    <input
                                                        type="range"
                                                        min={60}
                                                        max={100}
                                                        value={Math.round(options.quality * 100)}
                                                        onChange={(e) => updateOptions({ quality: Number(e.target.value) / 100 })}
                                                        className="mt-3 block w-full accent-red-700"
                                                    />
                                                </label>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Image Output Format Choice */}
                {imageCount > 0 && (
                    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm">
                        <span className="font-bold text-gray-900">Image output:</span>
                        <label className="inline-flex cursor-pointer items-center gap-2">
                            <input
                                type="radio"
                                name="image-output"
                                className="size-4 accent-red-700"
                                checked={imageOutput === "images"}
                                onChange={() => {
                                    setImageOutput("images");
                                    clearOutputs();
                                }}
                            />
                            <span>Separate B&amp;W images ({options.mode === "bw" || options.grayFormat === "lossless" ? "PNG" : "JPG"})</span>
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-2">
                            <input
                                type="radio"
                                name="image-output"
                                className="size-4 accent-red-700"
                                checked={imageOutput === "pdf"}
                                onChange={() => {
                                    setImageOutput("pdf");
                                    clearOutputs();
                                }}
                            />
                            <span>Combine {imageCount === 1 ? "image" : `all ${imageCount} images`} into one B&amp;W PDF</span>
                        </label>
                    </div>
                )}

                {/* 5. Live Before / After Preview */}
                {previewItem && (
                    <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <Eye size={17} aria-hidden="true" className="text-red-700" />
                                <h2 className="text-sm font-bold text-gray-900">
                                    Live Preview — <span className="font-normal text-gray-600">{previewItem.file.name}</span>
                                </h2>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {/* Page stepper for PDFs */}
                                {previewItem.kind === "pdf" && previewTotalPages > 1 && (
                                    <div className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-1.5 py-1 text-xs font-semibold">
                                        <button
                                            type="button"
                                            aria-label="Previous page"
                                            disabled={previewPage <= 1 || previewBusy}
                                            onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                                            className="rounded p-1 hover:bg-white disabled:opacity-40 cursor-pointer"
                                        >
                                            <ChevronLeft size={14} />
                                        </button>
                                        <span className="px-1.5">
                                            Page {previewPage} / {previewTotalPages}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label="Next page"
                                            disabled={previewPage >= previewTotalPages || previewBusy}
                                            onClick={() => setPreviewPage((p) => Math.min(previewTotalPages, p + 1))}
                                            className="rounded p-1 hover:bg-white disabled:opacity-40 cursor-pointer"
                                        >
                                            <ChevronRight size={14} />
                                        </button>
                                    </div>
                                )}

                                {/* View toggle */}
                                <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs font-semibold">
                                    {([
                                        ["split", "Before / After"],
                                        ["bw", "B&W Only"],
                                        ["original", "Original"],
                                    ] as const).map(([m, label]) => (
                                        <button
                                            key={m}
                                            type="button"
                                            onClick={() => setPreviewMode(m)}
                                            className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                                                previewMode === m ? "bg-white text-red-700 shadow-xs" : "text-gray-600 hover:text-gray-900"
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {previewError ? (
                            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{previewError}</p>
                        ) : (
                            <div className="relative mx-auto flex max-h-[540px] min-h-[260px] w-full items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-100 p-2">
                                {previewBusy && !origUrl && (
                                    <p className="text-sm font-medium text-gray-600">Rendering page preview…</p>
                                )}
                                {origUrl && (
                                    <div className="relative inline-block max-h-[520px] select-none overflow-hidden rounded-lg bg-white shadow-sm">
                                        {/* Base layer: B&W (or original if viewing original) */}
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={previewMode === "original" || !bwUrl ? origUrl : bwUrl}
                                            alt={previewMode === "original" ? "Original color page" : "Black and white preview"}
                                            className="block max-h-[520px] w-auto object-contain"
                                        />

                                        {/* Split comparison overlay */}
                                        {previewMode === "split" && bwUrl && (
                                            <>
                                                <div
                                                    className="pointer-events-none absolute inset-0 overflow-hidden"
                                                    style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                                                >
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={origUrl}
                                                        alt="Original color comparison"
                                                        className="block h-full w-full object-contain"
                                                    />
                                                </div>
                                                <div
                                                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-red-600 shadow"
                                                    style={{ left: `${splitPos}%` }}
                                                >
                                                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-700 px-2 py-0.5 text-[11px] font-bold text-white shadow">
                                                        ↔
                                                    </span>
                                                </div>
                                                <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/65 px-2 py-0.5 text-[11px] font-semibold text-white">
                                                    Original
                                                </span>
                                                <span className="pointer-events-none absolute right-2 top-2 rounded bg-red-700/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                                                    Black &amp; White
                                                </span>
                                                <input
                                                    type="range"
                                                    aria-label="Before and after comparison slider"
                                                    min={0}
                                                    max={100}
                                                    value={splitPos}
                                                    onChange={(e) => setSplitPos(Number(e.target.value))}
                                                    className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                                                />
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                        {options.mode === "vector" && previewItem.kind === "pdf" && (
                            <p className="text-xs text-gray-600">
                                Vector Grayscale keeps your original fonts and vector graphics selectable — preview shows the tonal grayscale result.
                            </p>
                        )}
                    </div>
                )}

                {/* 6. Primary Convert Button */}
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        className={primaryBtn}
                        disabled={!items.length}
                        onClick={() => void runConversion()}
                    >
                        <Contrast size={18} aria-hidden="true" />
                        <span>
                            Convert {items.length > 1 ? `${items.length} files` : items[0]?.kind === "image" ? "Image" : "PDF"} to Black &amp; White
                        </span>
                    </button>
                    {items.length > 0 && pdfCount > 0 && options.mode !== "vector" && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-gray-600">
                            <BookOpen size={14} aria-hidden="true" />
                            Large 100–150 page books are processed page-by-page to keep memory low.
                        </span>
                    )}
                </div>
            </fieldset>

            {/* Progress Bar */}
            {working && (
                <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p role="status" className="text-sm font-semibold text-gray-900">
                            {working.label} {working.total > 1 ? `(${percent}%)` : ""}
                        </p>
                        <button type="button" className={btn} onClick={() => jobRef.current?.abort()}>
                            Cancel
                        </button>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
                        <div
                            className="h-full rounded-full bg-red-700 transition-all duration-150"
                            style={{ width: `${Math.max(4, percent)}%` }}
                        />
                    </div>
                </div>
            )}

            {notice && (
                <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    {notice}
                </p>
            )}

            {errors.length > 0 && (
                <ul aria-label="Conversion errors" className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                    {errors.map((err) => (
                        <li key={err.id}>
                            <strong className="break-all">{err.name}</strong>
                            <p>{err.detail}</p>
                        </li>
                    ))}
                </ul>
            )}

            {/* Results */}
            {results.length > 0 && (
                <section aria-label="Converted black and white files" className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-gray-900">
                            Ready to download ({results.length} {results.length === 1 ? "file" : "files"})
                        </h2>
                        {results.length > 1 && (
                            <button type="button" className={btn} disabled={busy} onClick={() => void downloadAllZip()}>
                                <FileArchive size={16} aria-hidden="true" />
                                {zipping ? "Creating ZIP…" : "Download all as ZIP"}
                            </button>
                        )}
                    </div>

                    <div className="space-y-2.5">
                        {results.map((res) => {
                            const smaller = res.blob.size < res.originalSize;
                            const pct = res.originalSize > 0 ? Math.round(((res.originalSize - res.blob.size) / res.originalSize) * 100) : 0;
                            return (
                                <div key={res.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
                                    <div className="mr-auto min-w-0">
                                        <p className="break-all text-sm font-bold text-gray-900">{res.name}</p>
                                        <p className="text-xs text-gray-600">
                                            {res.detail} · {formatBytes(res.blob.size)}
                                            {smaller && pct > 5 ? ` (${pct}% smaller)` : ""}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        className={btn}
                                        onClick={() => setOpenResult(openResult?.id === res.id ? null : res)}
                                    >
                                        {openResult?.id === res.id ? "Hide preview" : "Preview"}
                                    </button>
                                    <button
                                        type="button"
                                        className={primaryBtn}
                                        onClick={() => downloadBlob(res.blob, res.name)}
                                    >
                                        <Download size={16} aria-hidden="true" />
                                        Download {res.kind === "pdf" ? "PDF" : "Image"}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {openResult && openResultUrl && (
                        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                            {openResult.kind === "pdf" ? (
                                <iframe
                                    title={`Preview of ${openResult.name}`}
                                    src={openResultUrl}
                                    className="h-[68vh] w-full bg-white"
                                />
                            ) : (
                                <div className="flex justify-center bg-gray-100 p-4">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={openResultUrl}
                                        alt={`Black and white output ${openResult.name}`}
                                        className="max-h-[65vh] w-auto rounded shadow-sm"
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </section>
            )}
        </section>
    );
}
