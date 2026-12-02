"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Copy, Download, ScanText, X } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { OCR_LANGUAGES } from "@/lib/ocr-languages";
import { MAX_OCR_FILES, MAX_OCR_PAGES, OCR_ACCEPT, pdfFile, runOcr, type OcrOptions, type OcrPage } from "@/lib/ocr";
import { bytesToBlob, downloadBlob, formatBytes, uid } from "@/lib/pdf-utils";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const input = "mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900";
const initial: OcrOptions = { language: "eng", english: false, dpi: 220, layout: "auto", preprocessing: "original", rotation: 0, range: "", reuseText: false, searchablePdf: true, password: "" };

function Field({ name, children }: { name: string; children: ReactNode }) {
    return <label className="block text-sm font-semibold text-gray-800">{name}{children}</label>;
}

export default function OcrClient() {
    const [files, setFiles] = useState<{ id: string; file: File }[]>([]);
    const [options, setOptions] = useState(initial);
    const [working, setWorking] = useState("");
    const [progress, setProgress] = useState<number>();
    const [pages, setPages] = useState<OcrPage[]>([]);
    const [errors, setErrors] = useState<{ file: string; detail: string }[]>([]);
    const [selected, setSelected] = useState(0);
    const [pdf, setPdf] = useState<Blob>();
    const [notice, setNotice] = useState("");
    const [preview, setPreview] = useState(false);
    const [url, setUrl] = useState("");
    const controller = useRef<AbortController | null>(null);
    const active = pages[selected];
    const hasPdf = files.some(({ file }) => pdfFile(file));

    useEffect(() => () => controller.current?.abort(), []);
    useEffect(() => {
        if (!pdf || !preview) return;
        const source = URL.createObjectURL(pdf);
        setUrl(source);
        return () => URL.revokeObjectURL(source);
    }, [pdf, preview]);

    function clearOutput() {
        setPages([]); setErrors([]); setSelected(0); setPdf(undefined); setUrl(""); setPreview(false);
    }

    function update(patch: Partial<OcrOptions>) {
        setOptions((current) => ({ ...current, ...patch }));
    }

    function add(accepted: File[], rejected: number) {
        if (controller.current) return;
        const room = MAX_OCR_FILES - files.length;
        const added = accepted.slice(0, room).map((file) => ({ id: uid(), file }));
        if (added.length) { setFiles((current) => [...current, ...added]); clearOutput(); }
        setNotice([rejected ? "Choose PDF, JPG, PNG, WebP or AVIF files." : "", accepted.length > room ? `A batch holds up to ${MAX_OCR_FILES} files.` : ""].filter(Boolean).join(" "));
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
            const result = await runOcr(files.map(({ file }) => file), options, job.signal, (message, value) => {
                setWorking(message); setProgress(value);
            });
            setPages(result.pages);
            setErrors(result.errors);
            if (result.bytes) setPdf(bytesToBlob(result.bytes));
            setNotice(result.cancelled ? "OCR stopped. Completed pages are available below."
                : result.pages.length ? `${result.pages.length} ${result.pages.length === 1 ? "page" : "pages"} processed. Review the text before using it.` : "");
        } catch (error) { setNotice(error instanceof Error ? error.message : "OCR could not complete this batch."); }
        finally { controller.current = null; setWorking(""); setProgress(undefined); }
    }

    const allText = () => pages.map(({ text }) => text).join("\n\n\f\n\n");

    return <section aria-label="OCR tool" className="space-y-4">
        <fieldset disabled={!!working} className="min-w-0 space-y-4">
            {files.length < MAX_OCR_FILES && <FileDropzone onFiles={add} accept={OCR_ACCEPT} reportRejected compact={!!files.length}
                label={files.length ? "Add more files" : "Click to select PDFs or images"} />}
            <p className="text-center text-sm text-gray-600">PDF, JPG, PNG, WebP or AVIF. Up to {MAX_OCR_FILES} files and {MAX_OCR_PAGES} selected pages per batch.</p>
            {!!files.length && <ul className="max-h-48 divide-y divide-gray-100 overflow-auto rounded-xl border border-gray-200" aria-label="OCR input files">
                {files.map(({ id, file }) => <li key={id} className="flex items-center gap-3 px-3 py-2">
                    <span className="mr-auto min-w-0 break-all text-sm font-semibold">{file.name} <span className="font-normal text-gray-600">· {formatBytes(file.size)}</span></span>
                    <button className={button} type="button" aria-label={`Remove ${file.name}`} onClick={() => {
                        setFiles((current) => current.filter((item) => item.id !== id)); clearOutput();
                    }}><X size={16} aria-hidden="true" /></button>
                </li>)}
            </ul>}
            <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-2">
                <Field name="Document language"><select className={input} value={options.language} onChange={(event) => update({ language: event.target.value })}>
                    {OCR_LANGUAGES.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
                </select></Field>
                <Field name="Text layout"><select className={input} value={options.layout} onChange={(event) => update({ layout: event.target.value as OcrOptions["layout"] })}>
                    <option value="auto">Automatic page layout</option><option value="block">One block of text</option>
                    <option value="sparse">Scattered text</option><option value="line">Single line</option>
                </select></Field>
                {options.language !== "eng" && <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                    <input type="checkbox" checked={options.english} onChange={(event) => update({ english: event.target.checked })} /> Recognize English as well
                </label>}
                <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                    <input type="checkbox" checked={options.searchablePdf} onChange={(event) => update({ searchablePdf: event.target.checked })} /> Also create a searchable PDF
                </label>
            </div>
            <details className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <summary className="cursor-pointer font-bold text-gray-900">Advanced OCR settings</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field name="Image treatment"><select className={input} value={options.preprocessing} onChange={(event) => update({ preprocessing: event.target.value as OcrOptions["preprocessing"] })}>
                        <option value="original">Original image</option><option value="contrast">Grayscale with stronger contrast</option>
                    </select></Field>
                    <Field name="Rotate all inputs"><select className={input} value={options.rotation} onChange={(event) => update({ rotation: Number(event.target.value) as OcrOptions["rotation"] })}>
                        {[0, 90, 180, 270].map((angle) => <option key={angle} value={angle}>{angle}° clockwise</option>)}
                    </select></Field>
                    {hasPdf && <>
                        <Field name="PDF page range (optional)"><input className={input} placeholder="1-4, 7" maxLength={400} value={options.range} onChange={(event) => update({ range: event.target.value })} /></Field>
                        <Field name="PDF render resolution"><select className={input} value={options.dpi} onChange={(event) => update({ dpi: Number(event.target.value) as OcrOptions["dpi"] })}>
                            {[150, 220, 300].map((dpi) => <option key={dpi} value={dpi}>{dpi} DPI</option>)}
                        </select></Field>
                        <Field name="PDF password (optional)"><input className={input} type="password" autoComplete="off" value={options.password} onChange={(event) => update({ password: event.target.value })} /></Field>
                        <label className="flex items-center gap-2 text-sm font-semibold">
                            <input type="checkbox" checked={options.reuseText} disabled={options.rotation !== 0} onChange={(event) => update({ reuseText: event.target.checked })} /> Reuse existing PDF text
                        </label>
                        <p className="text-sm text-gray-600 sm:col-span-2">The range applies to each PDF. Leave existing-text reuse off for scanned pages that also contain selectable headers or page numbers.</p>
                    </>}
                </div>
            </details>
            <button type="button" className={primary} disabled={!files.length} onClick={() => void start()}><ScanText size={17} aria-hidden="true" /> Recognize text</button>
        </fieldset>
        {!!working && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-100 px-3 py-2">
            <div className="min-w-0 flex-1">
                <p role="status" className="break-all text-sm font-semibold">{working}</p>
                {progress !== undefined && <progress aria-label="Current page progress" className="w-full accent-red-700" value={progress} max={1} />}
            </div>
            <button className={button} type="button" onClick={() => { controller.current?.abort(); setWorking("Stopping OCR…"); }}>Cancel</button>
        </div>}
        {notice && <p role="status" className="text-sm text-gray-700">{notice}</p>}
        {!!errors.length && <ul aria-label="OCR errors" className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            {errors.map(({ file, detail }, index) => <li key={`${file}-${index}`}><strong className="break-all">{file}</strong><p>{detail}</p></li>)}
        </ul>}
        {active && <section aria-label="OCR results" className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <h2 className="font-bold text-gray-900">Recognized text</h2>
            <Field name="Result page"><select className={input} value={selected} onChange={(event) => setSelected(Number(event.target.value))}>
                {pages.map(({ file, page }, index) => <option key={index} value={index}>{index + 1}. {file} · page {page}</option>)}
            </select></Field>
            <p className="text-sm text-gray-700">{active.native ? "Existing PDF text" : active.confidence !== null ? `OCR confidence estimate: ${Math.round(active.confidence)}%` : "OCR result"}</p>
            <Field name="Review and edit"><textarea className={input} dir="auto" rows={9} value={active.text} placeholder="No text was recognized on this page."
                onChange={(event) => {
                    const text = event.target.value;
                    setPages((current) => current.map((page, index) => index === selected ? { ...page, text } : page));
                }} /></Field>
            <p className="text-sm text-gray-600">Your edits are included in TXT and copied text. The searchable PDF keeps the original OCR layer aligned with the page.</p>
            <div className="flex flex-wrap gap-2">
                <button className={button} type="button" onClick={() => downloadBlob(new Blob([allText()], { type: "text/plain;charset=utf-8" }), "ocr-text.txt")}><Download size={16} aria-hidden="true" /> Download TXT</button>
                <button className={button} type="button" onClick={() => {
                    void (async () => {
                        try { await navigator.clipboard.writeText(active.text); setNotice("Page text copied."); }
                        catch { setNotice("Clipboard access is unavailable. Download the TXT file instead."); }
                    })();
                }}><Copy size={16} aria-hidden="true" /> Copy page text</button>
                {pdf && <>
                    <button className={primary} type="button" onClick={() => downloadBlob(pdf, "searchable-ocr.pdf")}>Download searchable PDF</button>
                    <button className={button} type="button" onClick={() => { setUrl(""); setPreview(!preview); }}>{preview ? "Hide PDF preview" : "Preview PDF"}</button>
                </>}
            </div>
            {preview && url && <iframe src={url} title="Searchable PDF preview" className="h-[65vh] w-full rounded-lg border border-gray-200 bg-white" />}
        </section>}
    </section>;
}
