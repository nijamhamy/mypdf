import { PDFDocument } from "pdf-lib";
import type { Worker } from "tesseract.js";
import { readPhoto, SCAN_IMAGE_TYPES } from "./document-scan";
import { parsePageRange } from "./pdf-utils";

export const OCR_ACCEPT = `application/pdf,.pdf,${SCAN_IMAGE_TYPES}`;
export const MAX_OCR_FILES = 20;
export const MAX_OCR_PAGES = 100;

export type OcrOptions = {
    language: string; english: boolean; dpi: 150 | 220 | 300;
    layout: "auto" | "block" | "sparse" | "line";
    preprocessing: "original" | "contrast";
    rotation: 0 | 90 | 180 | 270; range: string; reuseText: boolean;
    searchablePdf: boolean; password: string;
};

export type OcrPage = {
    file: string; page: number; text: string; confidence: number | null; native: boolean;
};

export function pdfFile(file: File) {
    return file.type === "application/pdf" || /\.pdf$/i.test(file.name);
}

function check(signal: AbortSignal, failure?: Error) {
    signal.throwIfAborted();
    if (failure) throw failure;
}

function untilStopped<T>(task: Promise<T>, signal: AbortSignal) {
    return new Promise<T>((resolve, reject) => {
        const stop = () => reject(signal.reason);
        signal.addEventListener("abort", stop, { once: true });
        if (signal.aborted) stop();
        task.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
    });
}

function canvasFor(width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(width));
    canvas.height = Math.max(1, Math.ceil(height));
    return canvas;
}

function context(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Image processing is unavailable in this browser.");
    return ctx;
}

function enhanced(source: HTMLCanvasElement) {
    const output = canvasFor(source.width, source.height);
    const ctx = context(output);
    ctx.drawImage(source, 0, 0);
    const image = ctx.getImageData(0, 0, output.width, output.height);
    const { data } = image;
    for (let index = 0; index < data.length; index += 4) {
        const tone = (data[index] * 77 + data[index + 1] * 150 + data[index + 2] * 29) / 256;
        data[index] = data[index + 1] = data[index + 2] = (tone - 128) * 1.35 + 139;
    }
    ctx.putImageData(image, 0, 0);
    return output;
}

function rotate(source: HTMLCanvasElement, degrees: OcrOptions["rotation"]) {
    if (!degrees) return source;
    const sideways = degrees % 180 !== 0;
    const result = canvasFor(sideways ? source.height : source.width, sideways ? source.width : source.height);
    const ctx = context(result);
    ctx.translate(result.width / 2, result.height / 2);
    ctx.rotate(degrees * Math.PI / 180);
    ctx.drawImage(source, -source.width / 2, -source.height / 2);
    source.width = source.height = 1;
    return result;
}

async function jpeg(canvas: HTMLCanvasElement) {
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((image) => {
        if (image?.type === "image/jpeg") resolve(image);
        else reject(new Error("The page image could not be saved."));
    }, "image/jpeg", .94));
    return blob.arrayBuffer();
}

export async function appendSearchablePage(output: PDFDocument, source: HTMLCanvasElement, overlay: Uint8Array, width: number, height: number) {
    const textDoc = await PDFDocument.load(overlay, { updateMetadata: false });
    const textPage = textDoc.getPage(0);
    const layer = textPage.node.Contents() ? await output.embedPage(textPage) : null;
    const image = await output.embedJpg(await jpeg(source));
    const page = output.addPage([width, height]);
    page.drawImage(image, { x: 0, y: 0, width, height });
    if (layer) page.drawPage(layer, { x: 0, y: 0, width, height });
}

export async function runOcr(files: File[], options: OcrOptions, signal: AbortSignal, onStatus: (message: string, progress?: number) => void) {
    const output = options.searchablePdf ? await PDFDocument.create() : null;
    const pages: OcrPage[] = [];
    const errors: { file: string; detail: string }[] = [];
    const engineAbort = new AbortController();
    const stopEngine = () => engineAbort.abort(signal.reason);
    signal.addEventListener("abort", stopEngine);
    if (signal.aborted) stopEngine();
    let worker: Worker | undefined;
    let failure: Error | undefined;
    let currentPage = "";

    async function getWorker() {
        if (worker) return worker;
        const { createWorker, PSM } = await import("tesseract.js");
        check(engineAbort.signal, failure);
        const language = options.english && options.language !== "eng" ? `${options.language}+eng` : options.language;
        const layouts = { auto: PSM.AUTO, block: PSM.SINGLE_BLOCK, sparse: PSM.SPARSE_TEXT, line: PSM.SINGLE_LINE };
        const pending = createWorker(language, 1, {
            logger: ({ status, progress }) => {
                if (engineAbort.signal.aborted) return;
                if (status === "recognizing text") onStatus(currentPage, progress);
                else if (!worker) onStatus("Loading OCR engine and language data…");
            },
            errorHandler: (error: unknown) => {
                failure = new Error(`OCR engine error. ${String(error)}`);
                engineAbort.abort(failure);
            },
        }).then((instance) => {
            if (engineAbort.signal.aborted) void instance.terminate().catch(() => {});
            return instance;
        });
        worker = await untilStopped(pending, engineAbort.signal);
        await untilStopped(worker.setParameters({ tessedit_pageseg_mode: layouts[options.layout], user_defined_dpi: "220" }), engineAbort.signal);
        return worker;
    }

    async function readPage(canvas: HTMLCanvasElement, file: string, number: number, width: number, height: number) {
        const engine = await getWorker();
        check(engineAbort.signal, failure);
        currentPage = `${file} · page ${number}`;
        onStatus(currentPage, 0);
        const input = options.preprocessing === "contrast" ? enhanced(canvas) : canvas;
        try {
            const { data } = await untilStopped(engine.recognize(input, { pdfTextOnly: true, rotateAuto: false }, {
                text: true, pdf: !!output,
            }), engineAbort.signal);
            check(engineAbort.signal, failure);
            if (output) {
                if (!data.pdf) throw new Error("The OCR engine did not produce a searchable PDF layer.");
                await appendSearchablePage(output, canvas, new Uint8Array(data.pdf), width, height);
            }
            pages.push({ file, page: number, text: (data.text ?? "").trim(), confidence: data.confidence, native: false });
            onStatus(currentPage, 1);
        } finally { if (input !== canvas) input.width = input.height = 1; }
    }

    async function readPdf(file: File) {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const bytes = await file.arrayBuffer();
        check(engineAbort.signal, failure);
        const assets = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/`;
        const task = pdfjs.getDocument({
            data: new Uint8Array(options.reuseText && output ? bytes.slice(0) : bytes),
            password: options.password || undefined, stopAtErrors: true, enableXfa: true,
            cMapUrl: `${assets}cmaps/`, cMapPacked: true, standardFontDataUrl: `${assets}standard_fonts/`, wasmUrl: `${assets}wasm/`,
        });
        let source: PDFDocument | null | undefined;
        try {
            const pdf = await untilStopped(task.promise, engineAbort.signal);
            if (pdf.isPureXfa) throw new Error("Open this XFA form in a compatible PDF viewer and save a regular PDF copy before running OCR.");
            const range = parsePageRange(options.range, pdf.numPages);
            const indices = range ? [...new Set(range)] : [];
            if (!indices.length) throw new Error(`Enter a valid page range from 1 to ${pdf.numPages}.`);
            if (pages.length + indices.length > MAX_OCR_PAGES) throw new Error(`The selected pages exceed the ${MAX_OCR_PAGES}-page batch limit. Try a smaller page range.`);
            const canvas = canvasFor(1, 1);
            try {
                for (const index of indices) {
                    check(engineAbort.signal, failure);
                    onStatus(`${file.name} · preparing page ${index + 1}`);
                    const page = await untilStopped(pdf.getPage(index + 1), engineAbort.signal);
                    try {
                        if (options.reuseText && options.rotation === 0) {
                            const { items } = await untilStopped(page.getTextContent(), engineAbort.signal);
                            const text = items.map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim();
                            if (text && !text.includes("\ufffd")) {
                                if (output && source === undefined) {
                                    source = await PDFDocument.load(bytes, { updateMetadata: false }).catch(() => null);
                                }
                                if (!output || source) {
                                    if (output && source) {
                                        const [copy] = await output.copyPages(source, [index]);
                                        output.addPage(copy);
                                    }
                                    pages.push({ file: file.name, page: index + 1, text, confidence: null, native: true });
                                    continue;
                                }
                            }
                        }
                        const rotation = (page.rotate + options.rotation) % 360;
                        const base = page.getViewport({ scale: 1, rotation });
                        const scale = Math.min(options.dpi / 72, 4000 / Math.max(base.width, base.height), Math.sqrt(9_000_000 / (base.width * base.height)));
                        const viewport = page.getViewport({ scale, rotation });
                        canvas.width = Math.max(1, Math.ceil(viewport.width));
                        canvas.height = Math.max(1, Math.ceil(viewport.height));
                        const render = page.render({ canvas, viewport, annotationMode: pdfjs.AnnotationMode.ENABLE, background: "#ffffff" });
                        const cancelRender = () => render.cancel();
                        engineAbort.signal.addEventListener("abort", cancelRender, { once: true });
                        try { await render.promise; } finally { engineAbort.signal.removeEventListener("abort", cancelRender); }
                        await readPage(canvas, file.name, index + 1, base.width, base.height);
                    } finally { page.cleanup(); }
                }
            } finally { canvas.width = canvas.height = 1; }
        } catch (error) {
            if (error instanceof Error && error.name === "PasswordException") throw new Error("Enter the correct password for this PDF.");
            throw error;
        } finally { await task.destroy().catch(() => {}); }
    }

    try {
        for (const file of files) {
            if (engineAbort.signal.aborted) break;
            try {
                if (pages.length >= MAX_OCR_PAGES) throw new Error(`The ${MAX_OCR_PAGES}-page batch limit has been reached.`);
                if (pdfFile(file)) await readPdf(file);
                else {
                    onStatus(`${file.name} · opening photo`);
                    const source = rotate(await readPhoto(file, 3200), options.rotation);
                    try {
                        const scale = Math.min(72 / 150, 595.28 / source.width, 841.89 / source.height);
                        await readPage(source, file.name, 1, source.width * scale, source.height * scale);
                    } finally { source.width = source.height = 1; }
                }
            } catch (error) {
                if (signal.aborted) break;
                errors.push({ file: file.name, detail: error instanceof Error ? error.message : "OCR could not open this file." });
            }
        }
    } finally {
        signal.removeEventListener("abort", stopEngine);
        if (worker) await worker.terminate().catch(() => {});
    }
    const bytes = output?.getPageCount() ? await output.save() : undefined;
    return { pages, errors, bytes, cancelled: signal.aborted };
}
