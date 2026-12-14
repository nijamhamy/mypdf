import type { PDFDocumentProxy } from "pdfjs-dist";

let workerReady = false;

export async function loadPdfJsDocument(data: ArrayBuffer): Promise<PDFDocumentProxy> {
    const pdfjs = await import("pdfjs-dist");
    if (!workerReady) {
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url
        ).toString();
        workerReady = true;
    }
    const task = pdfjs.getDocument({ data: new Uint8Array(data) });
    return task.promise;
}

export async function closePdfJsDocument(doc: PDFDocumentProxy | null | undefined): Promise<void> {
    if (!doc) return;
    try {
        const anyDoc = doc as unknown as { destroy?: () => Promise<void>; cleanup?: () => Promise<void> };
        if (typeof anyDoc.destroy === "function") await anyDoc.destroy();
        else if (typeof anyDoc.cleanup === "function") await anyDoc.cleanup();
    } catch {
        // best-effort cleanup
    }
}

export async function renderPdfPageToCanvas(
    doc: PDFDocumentProxy,
    pageNum: number,
    scale = 1.5
): Promise<HTMLCanvasElement> {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    return canvas;
}

export async function extractPdfPageText(doc: PDFDocumentProxy, pageNum: number): Promise<string> {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();
    return content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
}
