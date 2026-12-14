"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
    ArrowDown,
    ArrowUp,
    Check,
    ChevronLeft,
    ChevronRight,
    Copy,
    Download,
    FileCode2,
    FileText,
    Replace,
    ScanText,
    Sparkles,
    Trash2,
    Wand2,
    X,
} from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { OCR_LANGUAGES } from "@/lib/ocr-languages";
import { MAX_OCR_FILES, MAX_OCR_PAGES, OCR_ACCEPT, pdfFile, runOcr, type OcrOptions, type OcrPage } from "@/lib/ocr";
import { bytesToBlob, downloadBlob, formatBytes, uid } from "@/lib/pdf-utils";

const button =
    "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const input = "mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900";
const initial: OcrOptions = {
    language: "eng",
    english: false,
    dpi: 220,
    layout: "auto",
    preprocessing: "original",
    rotation: 0,
    range: "",
    reuseText: false,
    searchablePdf: true,
    password: "",
};

const QUICK_LANGUAGES = [
    { code: "eng", label: "English" },
    { code: "tam", label: "Tamil" },
    { code: "ara", label: "Arabic" },
    { code: "hin", label: "Hindi" },
    { code: "spa", label: "Spanish" },
    { code: "fra", label: "French" },
    { code: "deu", label: "German" },
] as const;

function Field({ name, children }: { name: string; children: ReactNode }) {
    return (
        <label className="block text-sm font-semibold text-gray-800">
            {name}
            {children}
        </label>
    );
}

function cleanLineBreaks(text: string): string {
    return text
        .replace(/\r\n/g, "\n")
        .replace(/([a-zA-Z0-9,;:])\n([a-zA-Z0-9])/g, "$1 $2")
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

function trimWhitespace(text: string): string {
    return text
        .split(/\r?\n/)
        .map((line) => line.replace(/[ \t]+/g, " ").trim())
        .filter((line, idx, arr) => line !== "" || (idx > 0 && arr[idx - 1] !== ""))
        .join("\n")
        .trim();
}

function countWords(text: string): number {
    const t = text.trim();
    return t ? t.split(/\s+/).length : 0;
}

export default function OcrClient() {
    const [files, setFiles] = useState<{ id: string; file: File }[]>([]);
    const [options, setOptions] = useState(initial);
    const [working, setWorking] = useState("");
    const [progress, setProgress] = useState<number>();
    const [pages, setPages] = useState<OcrPage[]>([]);
    const [errors, setErrors] = useState<{ file: string; detail: string }[]>([]);
    const [selected, setSelected] = useState(0);
    const [viewAll, setViewAll] = useState(false);
    const [pdf, setPdf] = useState<Blob>();
    const [notice, setNotice] = useState("");
    const [preview, setPreview] = useState(false);
    const [findText, setFindText] = useState("");
    const [replaceText, setReplaceText] = useState("");
    const [showFindReplace, setShowFindReplace] = useState(false);
    const [exportingDocx, setExportingDocx] = useState(false);
    const controller = useRef<AbortController | null>(null);

    const active = pages[selected];
    const hasPdf = files.some(({ file }) => pdfFile(file));

    useEffect(() => () => controller.current?.abort(), []);
    const url = useMemo(() => (pdf && preview ? URL.createObjectURL(pdf) : ""), [pdf, preview]);
    useEffect(() => {
        if (!url) return;
        return () => URL.revokeObjectURL(url);
    }, [url]);

    const stats = useMemo(() => {
        if (!pages.length) return null;
        const totalWords = pages.reduce((sum, p) => sum + countWords(p.text), 0);
        const totalChars = pages.reduce((sum, p) => sum + p.text.length, 0);
        const confValues = pages.map((p) => p.confidence).filter((c): c is number => c !== null);
        const avgConfidence = confValues.length
            ? Math.round(confValues.reduce((a, b) => a + b, 0) / confValues.length)
            : null;
        return { totalWords, totalChars, avgConfidence };
    }, [pages]);

    function clearOutput() {
        setPages([]);
        setErrors([]);
        setSelected(0);
        setViewAll(false);
        setPdf(undefined);
        setPreview(false);
    }

    function update(patch: Partial<OcrOptions>) {
        setOptions((current) => ({ ...current, ...patch }));
    }

    function add(accepted: File[], rejected: number) {
        if (controller.current) return;
        const room = MAX_OCR_FILES - files.length;
        const added = accepted.slice(0, room).map((file) => ({ id: uid(), file }));
        if (added.length) {
            setFiles((current) => [...current, ...added]);
            clearOutput();
        }
        setNotice(
            [
                rejected ? "Choose PDF, JPG, PNG, WebP or AVIF files." : "",
                accepted.length > room ? `A batch holds up to ${MAX_OCR_FILES} files.` : "",
            ]
                .filter(Boolean)
                .join(" ")
        );
    }

    function moveFile(index: number, delta: -1 | 1) {
        const next = index + delta;
        if (next < 0 || next >= files.length) return;
        setFiles((curr) => {
            const copy = [...curr];
            [copy[index], copy[next]] = [copy[next], copy[index]];
            return copy;
        });
        clearOutput();
    }

    async function start() {
        if (!files.length || controller.current) return;
        const job = new AbortController();
        controller.current = job;
        clearOutput();
        setNotice("");
        setWorking("Preparing documents…");
        setProgress(undefined);
        try {
            const result = await runOcr(
                files.map(({ file }) => file),
                options,
                job.signal,
                (message, value) => {
                    setWorking(message);
                    setProgress(value);
                }
            );
            setPages(result.pages);
            setErrors(result.errors);
            if (result.bytes) setPdf(bytesToBlob(result.bytes));
            setNotice(
                result.cancelled
                    ? "OCR stopped. Completed pages are available below."
                    : result.pages.length
                    ? `${result.pages.length} ${result.pages.length === 1 ? "page" : "pages"} processed. Review or clean up the text below.`
                    : ""
            );
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "OCR could not complete this batch.");
        } finally {
            controller.current = null;
            setWorking("");
            setProgress(undefined);
        }
    }

    const allText = () => pages.map(({ text }) => text).join("\n\n\f\n\n");
    const allMarkdown = () =>
        pages
            .map(({ file, page, text }) => `## ${file} — Page ${page}\n\n${text.trim() || "_No text recognized._"}`)
            .join("\n\n---\n\n");

    const allJson = () =>
        JSON.stringify(
            {
                exportedAt: new Date().toISOString(),
                language: options.language,
                pageCount: pages.length,
                pages: pages.map((p) => ({
                    file: p.file,
                    page: p.page,
                    nativeText: p.native,
                    confidence: p.confidence,
                    words: countWords(p.text),
                    text: p.text,
                })),
            },
            null,
            2
        );

    async function exportDocx() {
        if (!pages.length || exportingDocx) return;
        setExportingDocx(true);
        try {
            const { Document, HeadingLevel, Packer, Paragraph } = await import("docx");
            const children = pages.flatMap((p, idx) => {
                const blocks = [
                    new Paragraph({
                        text: `${p.file} — Page ${p.page}`,
                        heading: HeadingLevel.HEADING_2,
                        pageBreakBefore: idx > 0,
                    }),
                ];
                for (const line of p.text.split(/\r?\n/)) {
                    blocks.push(new Paragraph({ text: line }));
                }
                return blocks;
            });
            const doc = new Document({ sections: [{ children }] });
            const blob = await Packer.toBlob(doc);
            downloadBlob(blob, "ocr-extracted.docx");
            setNotice("Word (.docx) file downloaded.");
        } catch {
            setNotice("Could not generate Word (.docx) file. Download TXT or Markdown instead.");
        } finally {
            setExportingDocx(false);
        }
    }

    function applyCleanup(fn: (text: string) => string, scope: "current" | "all", label: string) {
        setPages((curr) =>
            curr.map((p, idx) => (scope === "all" || idx === selected ? { ...p, text: fn(p.text) } : p))
        );
        setNotice(`${label} applied to ${scope === "all" ? "all pages" : `page ${selected + 1}`}.`);
    }

    function applyFindReplace(scope: "current" | "all") {
        if (!findText) return;
        let replacements = 0;
        setPages((curr) =>
            curr.map((p, idx) => {
                if (scope !== "all" && idx !== selected) return p;
                const parts = p.text.split(findText);
                replacements += parts.length - 1;
                return { ...p, text: parts.join(replaceText) };
            })
        );
        setNotice(
            replacements > 0
                ? `Replaced ${replacements} occurrence${replacements === 1 ? "" : "s"}.`
                : `No matches found for "${findText}".`
        );
    }

    async function copyToClipboard(text: string, label: string) {
        try {
            await navigator.clipboard.writeText(text);
            setNotice(label);
        } catch {
            setNotice("Clipboard access is unavailable. Download the TXT file instead.");
        }
    }

    const confidenceBadge = (conf: number | null) => {
        if (conf === null) return null;
        const rounded = Math.round(conf);
        const cls =
            rounded >= 85
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : rounded >= 65
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-red-50 text-red-800 border-red-200";
        return (
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
                Confidence: {rounded}%
            </span>
        );
    };

    return (
        <section aria-label="OCR tool" className="space-y-4">
            <fieldset disabled={!!working} className="min-w-0 space-y-4">
                {files.length < MAX_OCR_FILES && (
                    <FileDropzone
                        onFiles={add}
                        accept={OCR_ACCEPT}
                        reportRejected
                        compact={!!files.length}
                        label={files.length ? "Add more PDFs or images" : "Click or drop PDFs or images to recognize text"}
                    />
                )}
                <p className="text-center text-sm text-gray-600">
                    PDF, JPG, PNG, WebP or AVIF · Up to {MAX_OCR_FILES} files and {MAX_OCR_PAGES} pages per batch · 100% browser-based.
                </p>

                {!!files.length && (
                    <div className="rounded-xl border border-gray-200 bg-white">
                        <div className="flex items-center justify-between border-b border-gray-100 px-3 py-2 text-xs font-semibold text-gray-600">
                            <span>{files.length} file{files.length === 1 ? "" : "s"} queued</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setFiles([]);
                                    clearOutput();
                                    setNotice("");
                                }}
                                className="inline-flex items-center gap-1 text-red-700 hover:underline"
                            >
                                <Trash2 size={13} aria-hidden="true" /> Clear all
                            </button>
                        </div>
                        <ul className="max-h-52 divide-y divide-gray-100 overflow-auto" aria-label="OCR input files">
                            {files.map(({ id, file }, idx) => (
                                <li key={id} className="flex items-center gap-2 px-3 py-2">
                                    <span className="mr-auto min-w-0 break-all text-sm font-semibold text-gray-900">
                                        {idx + 1}. {file.name}{" "}
                                        <span className="font-normal text-gray-500">· {formatBytes(file.size)}</span>
                                    </span>
                                    <button
                                        className={button}
                                        type="button"
                                        disabled={idx === 0}
                                        aria-label={`Move ${file.name} up`}
                                        onClick={() => moveFile(idx, -1)}
                                    >
                                        <ArrowUp size={14} aria-hidden="true" />
                                    </button>
                                    <button
                                        className={button}
                                        type="button"
                                        disabled={idx === files.length - 1}
                                        aria-label={`Move ${file.name} down`}
                                        onClick={() => moveFile(idx, 1)}
                                    >
                                        <ArrowDown size={14} aria-hidden="true" />
                                    </button>
                                    <button
                                        className={button}
                                        type="button"
                                        aria-label={`Remove ${file.name}`}
                                        onClick={() => {
                                            setFiles((current) => current.filter((item) => item.id !== id));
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

                <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-gray-600 mr-1">Quick languages:</span>
                        {QUICK_LANGUAGES.map(({ code, label }) => (
                            <button
                                key={code}
                                type="button"
                                onClick={() => update({ language: code })}
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                                    options.language === code
                                        ? "bg-red-700 text-white"
                                        : "border border-gray-200 bg-gray-50 text-gray-700 hover:border-red-400"
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field name="Document language (40+ supported)">
                            <select
                                className={input}
                                value={options.language}
                                onChange={(event) => update({ language: event.target.value })}
                            >
                                {OCR_LANGUAGES.map(({ code, label }) => (
                                    <option key={code} value={code}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field name="Text layout">
                            <select
                                className={input}
                                value={options.layout}
                                onChange={(event) => update({ layout: event.target.value as OcrOptions["layout"] })}
                            >
                                <option value="auto">Automatic page layout</option>
                                <option value="block">One block of text</option>
                                <option value="sparse">Scattered text (receipts / forms)</option>
                                <option value="line">Single line</option>
                            </select>
                        </Field>
                        {options.language !== "eng" && (
                            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                                <input
                                    type="checkbox"
                                    className="accent-red-700"
                                    checked={options.english}
                                    onChange={(event) => update({ english: event.target.checked })}
                                />{" "}
                                Recognize English alongside {OCR_LANGUAGES.find((l) => l.code === options.language)?.label}
                            </label>
                        )}
                        <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                            <input
                                type="checkbox"
                                className="accent-red-700"
                                checked={options.searchablePdf}
                                onChange={(event) => update({ searchablePdf: event.target.checked })}
                            />{" "}
                            Also create a searchable PDF with invisible selectable text layer
                        </label>
                    </div>
                </div>

                <details className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <summary className="cursor-pointer font-bold text-gray-900">Advanced OCR settings</summary>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <Field name="Image preprocessing">
                            <select
                                className={input}
                                value={options.preprocessing}
                                onChange={(event) =>
                                    update({ preprocessing: event.target.value as OcrOptions["preprocessing"] })
                                }
                            >
                                <option value="original">Original image</option>
                                <option value="contrast">Grayscale + high contrast (best for faded scans)</option>
                            </select>
                        </Field>
                        <Field name="Rotate all inputs">
                            <select
                                className={input}
                                value={options.rotation}
                                onChange={(event) => update({ rotation: Number(event.target.value) as OcrOptions["rotation"] })}
                            >
                                {[0, 90, 180, 270].map((angle) => (
                                    <option key={angle} value={angle}>
                                        {angle}° clockwise
                                    </option>
                                ))}
                            </select>
                        </Field>
                        {hasPdf && (
                            <>
                                <Field name="PDF page range (optional)">
                                    <input
                                        className={input}
                                        placeholder="1-4, 7"
                                        maxLength={400}
                                        value={options.range}
                                        onChange={(event) => update({ range: event.target.value })}
                                    />
                                </Field>
                                <Field name="PDF render resolution">
                                    <select
                                        className={input}
                                        value={options.dpi}
                                        onChange={(event) => update({ dpi: Number(event.target.value) as OcrOptions["dpi"] })}
                                    >
                                        {[150, 220, 300].map((dpi) => (
                                            <option key={dpi} value={dpi}>
                                                {dpi} DPI {dpi === 300 ? "(Sharpest for small print)" : dpi === 220 ? "(Balanced)" : "(Fastest)"}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field name="PDF password (optional)">
                                    <input
                                        className={input}
                                        type="password"
                                        autoComplete="off"
                                        value={options.password}
                                        onChange={(event) => update({ password: event.target.value })}
                                    />
                                </Field>
                                <label className="flex items-center gap-2 text-sm font-semibold">
                                    <input
                                        type="checkbox"
                                        className="accent-red-700"
                                        checked={options.reuseText}
                                        disabled={options.rotation !== 0}
                                        onChange={(event) => update({ reuseText: event.target.checked })}
                                    />{" "}
                                    Reuse existing digital PDF text
                                </label>
                            </>
                        )}
                    </div>
                </details>

                <button type="button" className={primary} disabled={!files.length} onClick={() => void start()}>
                    <ScanText size={17} aria-hidden="true" /> Recognize text
                </button>
            </fieldset>

            {!!working && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
                    <div className="min-w-0 flex-1">
                        <p role="status" className="break-all text-sm font-semibold text-blue-950">
                            {working}
                        </p>
                        {progress !== undefined && (
                            <progress
                                aria-label="Current page progress"
                                className="mt-1.5 h-2 w-full accent-red-700"
                                value={progress}
                                max={1}
                            />
                        )}
                    </div>
                    <button
                        className={button}
                        type="button"
                        onClick={() => {
                            controller.current?.abort();
                            setWorking("Stopping OCR…");
                        }}
                    >
                        Cancel
                    </button>
                </div>
            )}

            {notice && (
                <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-gray-800">
                    <Check size={15} className="text-emerald-700 shrink-0" aria-hidden="true" /> {notice}
                </p>
            )}

            {!!errors.length && (
                <ul aria-label="OCR errors" className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                    {errors.map(({ file, detail }, index) => (
                        <li key={`${file}-${index}`}>
                            <strong className="break-all">{file}</strong>
                            <p>{detail}</p>
                        </li>
                    ))}
                </ul>
            )}

            {active && stats && (
                <section aria-label="OCR results" className="space-y-4 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
                    {/* Summary Stats Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-bold text-gray-900">Recognized Text</h2>
                            <span className="rounded-full bg-white border border-gray-200 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                                {pages.length} {pages.length === 1 ? "page" : "pages"}
                            </span>
                            <span className="rounded-full bg-white border border-gray-200 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                                {stats.totalWords.toLocaleString()} words · {stats.totalChars.toLocaleString()} chars
                            </span>
                            {stats.avgConfidence !== null && confidenceBadge(stats.avgConfidence)}
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setViewAll(false)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                    !viewAll ? "bg-gray-900 text-white" : "bg-white border border-gray-300 text-gray-700"
                                }`}
                            >
                                Page by page
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewAll(true)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                    viewAll ? "bg-gray-900 text-white" : "bg-white border border-gray-300 text-gray-700"
                                }`}
                            >
                                All pages combined
                            </button>
                        </div>
                    </div>

                    {/* Post-OCR Cleanup & Find/Replace Toolbar */}
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            className={button}
                            onClick={() => applyCleanup(cleanLineBreaks, viewAll ? "all" : "current", "Line break cleanup")}
                        >
                            <Wand2 size={14} aria-hidden="true" /> Fix broken line wraps
                        </button>
                        <button
                            type="button"
                            className={button}
                            onClick={() => applyCleanup(trimWhitespace, viewAll ? "all" : "current", "Whitespace cleanup")}
                        >
                            <Sparkles size={14} aria-hidden="true" /> Trim extra spaces
                        </button>
                        <button
                            type="button"
                            className={button}
                            onClick={() => setShowFindReplace((s) => !s)}
                        >
                            <Replace size={14} aria-hidden="true" /> Find &amp; Replace
                        </button>
                    </div>

                    {showFindReplace && (
                        <div className="grid gap-2 rounded-xl border border-gray-200 bg-white p-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
                            <label className="text-xs font-semibold text-gray-700">
                                Find
                                <input
                                    className="mt-1 block w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                                    value={findText}
                                    onChange={(e) => setFindText(e.target.value)}
                                    placeholder="Text to find"
                                />
                            </label>
                            <label className="text-xs font-semibold text-gray-700">
                                Replace with
                                <input
                                    className="mt-1 block w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                                    value={replaceText}
                                    onChange={(e) => setReplaceText(e.target.value)}
                                    placeholder="Replacement"
                                />
                            </label>
                            <button type="button" className={button} disabled={!findText} onClick={() => applyFindReplace("current")}>
                                Replace page
                            </button>
                            <button type="button" className={primary} disabled={!findText} onClick={() => applyFindReplace("all")}>
                                Replace all
                            </button>
                        </div>
                    )}

                    {/* Editor Area */}
                    {!viewAll ? (
                        <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    className={button}
                                    disabled={selected === 0}
                                    onClick={() => setSelected((s) => Math.max(0, s - 1))}
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                <select
                                    aria-label="Result page"
                                    className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-900"
                                    value={selected}
                                    onChange={(event) => setSelected(Number(event.target.value))}
                                >
                                    {pages.map(({ file, page }, index) => (
                                        <option key={index} value={index}>
                                            {index + 1} / {pages.length} · {file} (page {page})
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    className={button}
                                    disabled={selected === pages.length - 1}
                                    onClick={() => setSelected((s) => Math.min(pages.length - 1, s + 1))}
                                    aria-label="Next page"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
                                <span>
                                    {active.native ? "Existing digital PDF text" : "Optical character recognition"} ·{" "}
                                    {countWords(active.text)} words
                                </span>
                                {confidenceBadge(active.confidence)}
                            </div>

                            <textarea
                                aria-label="Review and edit recognized text"
                                className="block w-full rounded-xl border border-gray-300 bg-white p-3.5 text-sm leading-relaxed text-gray-900 focus:border-red-600 focus:outline-none"
                                dir="auto"
                                rows={11}
                                value={active.text}
                                placeholder="No text was recognized on this page."
                                onChange={(event) => {
                                    const text = event.target.value;
                                    setPages((current) =>
                                        current.map((page, index) => (index === selected ? { ...page, text } : page))
                                    );
                                }}
                            />
                        </div>
                    ) : (
                        <textarea
                            aria-label="All recognized pages combined"
                            readOnly
                            className="block w-full rounded-xl border border-gray-300 bg-white p-3.5 text-sm leading-relaxed text-gray-900"
                            dir="auto"
                            rows={13}
                            value={allText()}
                        />
                    )}

                    {/* Multi-Format Export Bar */}
                    <div className="flex flex-wrap gap-2 pt-1">
                        {pdf && (
                            <button className={primary} type="button" onClick={() => downloadBlob(pdf, "searchable-ocr.pdf")}>
                                <Download size={16} aria-hidden="true" /> Searchable PDF
                            </button>
                        )}
                        <button
                            className={button}
                            type="button"
                            disabled={exportingDocx}
                            onClick={() => void exportDocx()}
                        >
                            <FileText size={15} aria-hidden="true" /> {exportingDocx ? "Building DOCX…" : "Word (.docx)"}
                        </button>
                        <button
                            className={button}
                            type="button"
                            onClick={() =>
                                downloadBlob(new Blob([allText()], { type: "text/plain;charset=utf-8" }), "ocr-text.txt")
                            }
                        >
                            <Download size={15} aria-hidden="true" /> TXT
                        </button>
                        <button
                            className={button}
                            type="button"
                            onClick={() =>
                                downloadBlob(
                                    new Blob([allMarkdown()], { type: "text/markdown;charset=utf-8" }),
                                    "ocr-text.md"
                                )
                            }
                        >
                            <Download size={15} aria-hidden="true" /> Markdown (.md)
                        </button>
                        <button
                            className={button}
                            type="button"
                            onClick={() =>
                                downloadBlob(
                                    new Blob([allJson()], { type: "application/json;charset=utf-8" }),
                                    "ocr-result.json"
                                )
                            }
                        >
                            <FileCode2 size={15} aria-hidden="true" /> JSON
                        </button>
                        <button
                            className={button}
                            type="button"
                            onClick={() => void copyToClipboard(active.text, "Current page text copied.")}
                        >
                            <Copy size={15} aria-hidden="true" /> Copy page
                        </button>
                        {pages.length > 1 && (
                            <button
                                className={button}
                                type="button"
                                onClick={() => void copyToClipboard(allText(), "All pages copied.")}
                            >
                                <Copy size={15} aria-hidden="true" /> Copy all ({pages.length})
                            </button>
                        )}
                        {pdf && (
                            <button
                                className={button}
                                type="button"
                                onClick={() => {
                                    setPreview(!preview);
                                }}
                            >
                                {preview ? "Hide PDF preview" : "Preview PDF"}
                            </button>
                        )}
                    </div>

                    {preview && url && (
                        <iframe
                            src={url}
                            title="Searchable PDF preview"
                            className="h-[65vh] w-full rounded-lg border border-gray-200 bg-white"
                        />
                    )}
                </section>
            )}
        </section>
    );
}
