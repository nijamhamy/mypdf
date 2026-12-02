import { AnnotationFlags, EncryptedPDFError, PDFDocument, PDFName, PDFSignature } from "pdf-lib";

export type FlattenOptions = {
    mode: "forms" | "pages";
    dpi: 120 | 180 | 240 | 300;
    format: "png" | "jpeg";
    quality: number;
    password: string;
};

export async function flattenFormFields(bytes: ArrayBuffer, signal: AbortSignal) {
    try {
        const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
        signal.throwIfAborted();
        if (pdf.catalog.getAcroForm()?.dict.has(PDFName.of("XFA"))) throw new Error("This file uses XFA forms. Save a regular PDF copy in your PDF viewer first.");
        const form = pdf.getForm();
        const fields = form.getFields();
        if (!fields.length) throw new Error("No interactive form fields were found. Choose Full-page flattening to make an image-only copy.");
        if (fields.some((field) => field instanceof PDFSignature)) throw new Error("This PDF has a signature field. Use Full-page flattening only if you need a visual copy and can discard digital signature validation.");
        if (fields.some((field) => field.acroField.getWidgets().some((widget) =>
            [AnnotationFlags.Hidden, AnnotationFlags.Invisible, AnnotationFlags.NoView].some((flag) => widget.hasFlag(flag))))) {
            throw new Error("This PDF contains hidden fields. Use Full-page flattening to copy only what the PDF viewer displays.");
        }
        try {
            form.flatten();
        } catch {
            throw new Error("Some form fields could not be flattened safely. Try Full-page flattening and compare all filled values with the original.");
        }
        if (form.getFields().length) throw new Error("Some interactive form fields remain in this PDF.");
        const output = await pdf.save({ updateFieldAppearances: false });
        signal.throwIfAborted();
        return { bytes: output, count: fields.length, pages: pdf.getPageCount(), reduced: 0 };
    } catch (error) {
        if (error instanceof EncryptedPDFError) {
            throw new Error("This PDF is encrypted. Open it in your PDF viewer and save an unencrypted copy, or choose Full-page flattening and enter its password.");
        }
        throw error;
    }
}

function encode(canvas: HTMLCanvasElement, options: FlattenOptions) {
    const type = options.format === "png" ? "image/png" : "image/jpeg";
    return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob?.type === type) resolve(blob);
            else reject(new Error("The rendered page could not be encoded."));
        }, type, options.quality);
    });
}

export async function flattenPdfPages(bytes: ArrayBuffer, options: FlattenOptions, signal: AbortSignal, progress: (page: number, total: number) => void) {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    const assets = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/`;
    const task = pdfjs.getDocument({
        data: new Uint8Array(bytes),
        password: options.password || undefined,
        cMapUrl: `${assets}cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${assets}standard_fonts/`,
        wasmUrl: `${assets}wasm/`,
        enableXfa: true,
        stopAtErrors: true,
    });
    let cancelRender: (() => void) | undefined;
    const cancel = () => cancelRender?.();
    signal.addEventListener("abort", cancel);
    const canvas = document.createElement("canvas");
    try {
        const pdf = await task.promise;
        signal.throwIfAborted();
        if (pdf.isPureXfa) throw new Error("This is an XFA form. Open it in a PDF viewer that supports XFA and print or export a regular PDF copy first.");
        if (!pdf.numPages) throw new Error("This PDF contains no pages.");
        const output = await PDFDocument.create();
        let reduced = 0;
        for (let index = 1; index <= pdf.numPages; index++) {
            signal.throwIfAborted();
            progress(index, pdf.numPages);
            const page = await pdf.getPage(index);
            try {
                signal.throwIfAborted();
                const base = page.getViewport({ scale: 1 });
                const desired = options.dpi / 72;
                const scale = Math.min(desired, 4096 / Math.max(base.width, base.height), Math.sqrt(10_000_000 / (base.width * base.height)));
                if (scale < desired) reduced++;
                const viewport = page.getViewport({ scale });
                canvas.width = Math.max(1, Math.ceil(viewport.width));
                canvas.height = Math.max(1, Math.ceil(viewport.height));
                const render = page.render({ canvas, viewport, background: "#fff", annotationMode: pdfjs.AnnotationMode.ENABLE });
                cancelRender = () => render.cancel();
                await render.promise;
                cancelRender = undefined;
                signal.throwIfAborted();
                const image = await (await encode(canvas, options)).arrayBuffer();
                const embedded = options.format === "png" ? await output.embedPng(image) : await output.embedJpg(image);
                const sheet = output.addPage([base.width, base.height]);
                sheet.drawImage(embedded, { x: 0, y: 0, width: base.width, height: base.height });
            } finally {
                cancelRender = undefined;
                page.cleanup();
            }
        }
        signal.throwIfAborted();
        return { bytes: await output.save(), count: 0, pages: pdf.numPages, reduced };
    } catch (error) {
        if (signal.aborted) signal.throwIfAborted();
        if (error instanceof Error && error.name === "PasswordException") {
            throw new Error("Enter the correct PDF password to flatten its pages.");
        }
        throw error;
    } finally {
        signal.removeEventListener("abort", cancel);
        canvas.width = canvas.height = 1;
        await task.destroy().catch(() => {});
    }
}
