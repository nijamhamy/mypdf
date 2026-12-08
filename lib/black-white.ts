import {
    EncryptedPDFError,
    PDFDocument,
    PDFName,
    concatTransformationMatrix,
    drawObject,
    fill,
    popGraphicsState,
    pushGraphicsState,
    rectangle,
    setFillingGrayscaleColor,
    setGraphicsState,
} from "pdf-lib";

/**
 * Colour → black & white engine.
 *
 * - "bw":     Clean 1-bit black & white. Adaptive (local) thresholding keeps text razor sharp,
 *             removes coloured backgrounds, and photos are detected and halftoned so they stay readable.
 * - "gray":   Enhanced grayscale. Paper/tints are whitened and contrast is boosted.
 * - "vector": Vector grayscale. Pages are not rasterised – a Saturation blend makes every colour gray,
 *             so text stays selectable and perfectly sharp at any zoom.
 */
export type BwMode = "bw" | "gray" | "vector";
export type BwDpi = 200 | 300 | 400 | 600;

export type BwOptions = {
    mode: BwMode;
    dpi: BwDpi;
    /** -40 (lighter) … +40 (darker / bolder text) */
    darkness: number;
    /** Remove coloured / gray backgrounds and paper tint. */
    cleanBackground: boolean;
    /** Detect photos and render them as a halftone (bw mode). */
    photos: boolean;
    /** Remove tiny dots and scanner noise (bw mode). */
    despeckle: boolean;
    /** 0 … 100 contrast boost (gray mode). */
    contrast: number;
    grayFormat: "jpeg" | "lossless";
    /** JPEG quality 0.6 … 1 */
    quality: number;
    password: string;
};

export const DEFAULT_BW_OPTIONS: BwOptions = {
    mode: "bw",
    dpi: 300,
    darkness: 0,
    cleanBackground: true,
    photos: true,
    despeckle: true,
    contrast: 35,
    grayFormat: "jpeg",
    quality: 0.85,
    password: "",
};

export type Processed =
    | { kind: "bw"; black: Uint8Array; width: number; height: number }
    | { kind: "gray"; gray: Uint8Array; width: number; height: number };

const clamp = (value: number, min: number, max: number) => (value < min ? min : value > max ? max : value);

/* ------------------------------------------------------------------------------------------------
 * Pure pixel processing (no DOM) – can run in a browser, a worker or Node.
 * ---------------------------------------------------------------------------------------------- */

/** Perceptual luminance (0.30 R + 0.59 G + 0.11 B), the same weights PDF blend modes use. */
export function toLuma(rgba: Uint8ClampedArray | Uint8Array, out = new Uint8Array(rgba.length >> 2)) {
    for (let i = 0, j = 0; j < out.length; i += 4, j++) {
        out[j] = (rgba[i] * 77 + rgba[i + 1] * 151 + rgba[i + 2] * 28 + 128) >> 8;
    }
    return out;
}

/** Fast separable box mean with radius r (O(n), independent of r). */
export function boxMean(src: Uint8Array, width: number, height: number, r: number) {
    const span = 2 * r + 1;
    const inv = 1 / span;
    const tmp = new Uint8Array(src.length);
    const lastX = width - 1;
    for (let y = 0; y < height; y++) {
        const row = y * width;
        let sum = 0;
        for (let k = -r; k <= r; k++) sum += src[row + clamp(k, 0, lastX)];
        for (let x = 0; x < width; x++) {
            tmp[row + x] = sum * inv + 0.5;
            const add = x + r + 1;
            const sub = x - r;
            sum += src[row + (add < width ? add : lastX)] - src[row + (sub > 0 ? sub : 0)];
        }
    }
    const out = new Uint8Array(src.length);
    const acc = new Float64Array(width);
    const lastY = height - 1;
    for (let k = -r; k <= r; k++) {
        const row = clamp(k, 0, lastY) * width;
        for (let x = 0; x < width; x++) acc[x] += tmp[row + x];
    }
    for (let y = 0; y < height; y++) {
        const row = y * width;
        for (let x = 0; x < width; x++) out[row + x] = acc[x] * inv + 0.5;
        const add = Math.min(y + r + 1, lastY) * width;
        const sub = Math.max(y - r, 0) * width;
        for (let x = 0; x < width; x++) acc[x] += tmp[add + x] - tmp[sub + x];
    }
    return out;
}

export type PhotoMask = { mask: Uint8Array; block: number; cols: number; rows: number };

/**
 * Finds photo / illustration regions. Text and flat tints have one or two dominant tones;
 * photos spread across many tones. Works on blocks, then removes noise and fills holes.
 */
export function detectPhotos(gray: Uint8Array, width: number, height: number, dpi: number): PhotoMask {
    const block = Math.max(16, Math.round(dpi / 5));
    const cols = Math.ceil(width / block);
    const rows = Math.ceil(height / block);
    const blocks = cols * rows;
    // Per block: 16-bin tone histogram, pixel count, and whether the block has real tonal variety.
    const hist = new Uint32Array(blocks * 16);
    const size = new Uint32Array(blocks);
    const textured = new Uint8Array(blocks);
    for (let by = 0; by < rows; by++) {
        const y0 = by * block, y1 = Math.min(height, y0 + block);
        for (let bx = 0; bx < cols; bx++) {
            const x0 = bx * block, x1 = Math.min(width, x0 + block);
            const b = by * cols + bx;
            const h = b * 16;
            for (let y = y0; y < y1; y++) {
                let i = y * width + x0;
                for (let x = x0; x < x1; x++, i++) hist[h + (gray[i] >> 4)]++;
            }
            const n = (x1 - x0) * (y1 - y0);
            size[b] = n;
            // Count bins with >= 3% of pixels and measure tonal span (p95 - p05).
            let bins = 0, acc = 0, p05 = -1, p95 = 15;
            for (let k = 0; k < 16; k++) {
                const c = hist[h + k];
                if (c >= n * 0.03) bins++;
                acc += c;
                if (p05 < 0 && acc >= n * 0.05) p05 = k;
                if (acc >= n * 0.95 && p95 === 15) p95 = k;
            }
            // A block with at least 2 distinct tones spanning >= 2 bins (~32 gray levels) has real detail.
            textured[b] = bins >= 2 && (p95 - p05) >= 2 ? 1 : 0;
        }
    }
    // Decide on a 3×3 block neighbourhood (~15 mm): photos have wide tonal range AND many populated
    // mid-tone bins; scanned paper with noise/shadows has narrow range; text is bimodal (2-3 bins).
    const raw = new Uint8Array(blocks);
    const sum = new Uint32Array(16);
    for (let by = 0; by < rows; by++) for (let bx = 0; bx < cols; bx++) {
        sum.fill(0);
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const x = bx + dx, y = by + dy;
            if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
            const b = y * cols + x;
            n += size[b];
            for (let k = 0; k < 16; k++) sum[k] += hist[b * 16 + k];
        }
        let significant = 0, acc = 0, p05 = -1, p95 = 15;
        for (let k = 0; k < 16; k++) {
            if (k < 15 && sum[k] >= n * 0.03) significant++;
            acc += sum[k];
            if (p05 < 0 && acc >= n * 0.05) p05 = k;
            if (acc >= n * 0.95 && p95 === 15) p95 = k;
        }
        const span = p95 - p05;
        // Require wide tonal range (>= 4 bins = ~64 gray levels) and at least 4 populated tone bins,
        // so noisy/shadowed paper (narrow span) and black text on paper (bimodal) are not flagged.
        raw[by * cols + bx] = span >= 4 && significant >= 4 ? 1 : 0;
    }
    const neighbours = (src: Uint8Array, bx: number, by: number) => {
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const x = bx + dx, y = by + dy;
            if (x >= 0 && y >= 0 && x < cols && y < rows && src[y * cols + x]) count++;
        }
        return count;
    };
    // Opening: drop isolated photo blocks (e.g. a busy logo or heading).
    const opened = new Uint8Array(raw.length);
    for (let by = 0; by < rows; by++) for (let bx = 0; bx < cols; bx++) {
        const i = by * cols + bx;
        opened[i] = raw[i] && neighbours(raw, bx, by) >= 2 ? 1 : 0;
    }
    // Pictures in documents are rectangular: fill the bounding box of each region,
    // then grow it while the neighbouring row/column is still mostly textured (not plain paper).
    const mask = new Uint8Array(raw.length);
    const seen = new Uint8Array(raw.length);
    const stack: number[] = [];
    for (let start = 0; start < blocks; start++) {
        if (!opened[start] || seen[start]) continue;
        let x0 = cols, y0 = rows, x1 = -1, y1 = -1, count = 0;
        stack.push(start); seen[start] = 1;
        while (stack.length) {
            const b = stack.pop()!;
            const bx = b % cols, by = (b / cols) | 0;
            count++;
            if (bx < x0) x0 = bx; if (bx > x1) x1 = bx; if (by < y0) y0 = by; if (by > y1) y1 = by;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                const x = bx + dx, y = by + dy;
                if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
                const nb = y * cols + x;
                if (opened[nb] && !seen[nb]) { seen[nb] = 1; stack.push(nb); }
            }
        }
        if (count < 4) continue;
        const rowTex = (y: number) => { let s = 0; for (let x = x0; x <= x1; x++) s += textured[y * cols + x]; return s / (x1 - x0 + 1); };
        const colTex = (x: number) => { let s = 0; for (let y = y0; y <= y1; y++) s += textured[y * cols + x]; return s / (y1 - y0 + 1); };
        for (let grown = true; grown;) {
            grown = false;
            if (y0 > 0 && rowTex(y0 - 1) >= 0.45) { y0--; grown = true; }
            if (y1 < rows - 1 && rowTex(y1 + 1) >= 0.45) { y1++; grown = true; }
            if (x0 > 0 && colTex(x0 - 1) >= 0.45) { x0--; grown = true; }
            if (x1 < cols - 1 && colTex(x1 + 1) >= 0.45) { x1++; grown = true; }
        }
        for (let y = y0; y <= y1; y++) mask.fill(1, y * cols + x0, y * cols + x1 + 1);
    }
    return { mask, block, cols, rows };
}

/** Clean 1-bit conversion. Returns 1 for black, 0 for white. */
export function grayToBw(gray: Uint8Array, width: number, height: number, dpi: number, options: Pick<BwOptions, "darkness" | "cleanBackground" | "photos" | "despeckle">) {
    const n = width * height;
    const d = clamp(options.darkness, -40, 40);
    const mean = boxMean(gray, width, height, Math.max(4, Math.round(dpi / 12)));
    const low = 100 + d;
    const high = clamp(232 + d * 0.4, 200, 250);
    const k = clamp(0.14 - d / 350, 0.03, 0.3);
    const photo = options.photos ? detectPhotos(gray, width, height, dpi) : null;
    // Halftone tone curve – lightens photos slightly to compensate for printer dot gain.
    const gamma = clamp(0.85 + d / 100, 0.5, 1.4);
    const tone = new Float32Array(256);
    for (let v = 0; v < 256; v++) tone[v] = 255 * Math.pow(v / 255, gamma);

    const black = new Uint8Array(n);
    const dithered = options.despeckle ? new Uint8Array(n) : null;
    let errCur = new Float32Array(width + 2);
    let errNext = new Float32Array(width + 2);
    for (let y = 0; y < height; y++) {
        const swap = errCur; errCur = errNext; errNext = swap; errNext.fill(0);
        const row = y * width;
        const photoRow = photo ? ((y / photo.block) | 0) * photo.cols : 0;
        for (let x = 0; x < width; x++) {
            const i = row + x;
            const v = gray[i];
            const m = mean[i];
            let halftone = photo !== null && photo.mask[photoRow + ((x / photo.block) | 0)] === 1;
            // Keep flat shaded boxes as a light dot pattern when backgrounds are not removed.
            if (!halftone && !options.cleanBackground && v > low && v < high && Math.abs(v - m) < 12) halftone = true;
            if (halftone) {
                const value = tone[v] + errCur[x + 1];
                const out = value < 128 ? 0 : 255;
                black[i] = out ? 0 : 1;
                if (dithered) dithered[i] = 1;
                const e = value - out;
                errCur[x + 2] += e * 0.4375;
                errNext[x] += e * 0.1875;
                errNext[x + 1] += e * 0.3125;
                errNext[x + 2] += e * 0.0625;
            } else {
                black[i] = v <= low ? 1 : v >= high ? 0 : v < m * (1 - k) ? 1 : 0;
            }
        }
    }
    if (options.despeckle) despeckle(black, width, height, dpi >= 400 ? 2 : 1, dithered);
    return black;
}

/** Removes isolated specks up to (2r-1)² pixels that are fully surrounded by white. */
function despeckle(black: Uint8Array, width: number, height: number, r: number, skip: Uint8Array | null) {
    for (let y = r; y < height - r; y++) {
        for (let x = r; x < width - r; x++) {
            const i = y * width + x;
            if (!black[i] || skip?.[i]) continue;
            let clear = true;
            for (let k = -r; k <= r && clear; k++) {
                if (black[(y - r) * width + x + k] || black[(y + r) * width + x + k] || black[(y + k) * width + x - r] || black[(y + k) * width + x + r]) clear = false;
            }
            if (!clear) continue;
            for (let yy = y - r + 1; yy < y + r; yy++) for (let xx = x - r + 1; xx < x + r; xx++) black[yy * width + xx] = 0;
        }
    }
    // Fill single white pin-holes inside strokes.
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            const i = y * width + x;
            if (black[i] || skip?.[i]) continue;
            if (black[i - 1] && black[i + 1] && black[i - width] && black[i + width]) black[i] = 1;
        }
    }
}

/** Enhanced grayscale: whitens paper and coloured tints, keeps photos, boosts contrast. */
export function enhanceGray(gray: Uint8Array, width: number, height: number, dpi: number, options: Pick<BwOptions, "darkness" | "cleanBackground" | "contrast">) {
    const contrast = clamp(options.contrast, 0, 100);
    const bp = contrast * 0.5;
    const wp = 255 - contrast * 0.25;
    const gamma = clamp(1 + options.darkness / 60, 0.4, 1.7);
    const lut = new Uint8Array(256);
    for (let v = 0; v < 256; v++) lut[v] = 255 * Math.pow(clamp((v - bp) / (wp - bp), 0, 1), gamma) + 0.5;
    const out = new Uint8Array(gray.length);
    if (!options.cleanBackground) {
        for (let i = 0; i < gray.length; i++) out[i] = lut[gray[i]];
        return out;
    }
    const mean = boxMean(gray, width, height, Math.max(6, Math.round(dpi / 8)));
    const photo = detectPhotos(gray, width, height, dpi);
    for (let y = 0; y < height; y++) {
        const row = y * width;
        const photoRow = ((y / photo.block) | 0) * photo.cols;
        for (let x = 0; x < width; x++) {
            const i = row + x;
            const v = gray[i];
            const m = mean[i];
            let value = v;
            if (!photo.mask[photoRow + ((x / photo.block) | 0)] && m > 105) {
                // Anything within ~10% of the local paper brightness becomes pure white.
                const normalised = Math.min(255, (v * 255) / (m * 0.9));
                const t = Math.min(1, (m - 105) / 35);
                value = v + (normalised - v) * t;
            }
            out[i] = lut[value | 0];
        }
    }
    return out;
}

export function processPixels(rgba: Uint8ClampedArray | Uint8Array, width: number, height: number, dpi: number, options: BwOptions): Processed {
    const gray = toLuma(rgba);
    if (options.mode === "bw") return { kind: "bw", black: grayToBw(gray, width, height, dpi, options), width, height };
    if (options.mode === "gray") return { kind: "gray", gray: enhanceGray(gray, width, height, dpi, options), width, height };
    return { kind: "gray", gray, width, height };
}

/** Packs a black mask into PDF DeviceGray 1-bit rows (1 = white, rows padded to a byte). */
export function packBits(black: Uint8Array, width: number, height: number) {
    const stride = (width + 7) >> 3;
    const out = new Uint8Array(stride * height);
    for (let y = 0; y < height; y++) {
        const row = y * width;
        let o = y * stride;
        for (let x = 0; x < width; x += 8) {
            let byte = 0;
            for (let k = 0; k < 8; k++) {
                byte <<= 1;
                if (x + k >= width || !black[row + x + k]) byte |= 1;
            }
            out[o++] = byte;
        }
    }
    return out;
}

/** Adds a processed image as a full page. JPEG bytes are only used for gray JPEG output. */
export async function addProcessedPage(doc: PDFDocument, processed: Processed, pageWidth: number, pageHeight: number, jpeg?: Uint8Array | ArrayBuffer) {
    const { width, height } = processed;
    let ref;
    if (processed.kind === "bw") {
        ref = doc.context.register(doc.context.flateStream(packBits(processed.black, width, height), {
            Type: "XObject", Subtype: "Image", Width: width, Height: height, ColorSpace: "DeviceGray", BitsPerComponent: 1,
        }));
    } else if (jpeg) {
        ref = (await doc.embedJpg(jpeg)).ref;
    } else {
        ref = doc.context.register(doc.context.flateStream(processed.gray, {
            Type: "XObject", Subtype: "Image", Width: width, Height: height, ColorSpace: "DeviceGray", BitsPerComponent: 8,
        }));
    }
    const page = doc.addPage([pageWidth, pageHeight]);
    const name = page.node.newXObject("BW", ref);
    page.pushOperators(pushGraphicsState(), concatTransformationMatrix(pageWidth, 0, 0, pageHeight, 0, 0), drawObject(name), popGraphicsState());
}

/**
 * Vector grayscale. Each page gets a white backdrop, then a full-page rectangle with the
 * Saturation blend mode is painted on top. The result keeps the luminosity of every colour
 * but removes its saturation – text, vectors and images become gray without rasterising.
 */
export async function convertPdfVector(bytes: ArrayBuffer | Uint8Array, signal?: AbortSignal, progress?: (page: number, total: number) => void) {
    let pdf: PDFDocument;
    try {
        pdf = await PDFDocument.load(bytes, { updateMetadata: false });
    } catch (error) {
        if (error instanceof EncryptedPDFError) throw new Error("This PDF is password-protected. Choose Clean black & white or Enhanced grayscale and enter its password.");
        throw error;
    }
    signal?.throwIfAborted();
    try {
        const form = pdf.getForm();
        if (form.getFields().length) form.flatten();
    } catch { /* keep interactive fields if they cannot be flattened */ }
    const ctx = pdf.context;
    const gs = ctx.register(ctx.obj({ Type: "ExtGState", BM: "Saturation", ca: 1, CA: 1 }));
    const pages = pdf.getPages();
    for (const [index, page] of pages.entries()) {
        signal?.throwIfAborted();
        progress?.(index + 1, pages.length);
        const { x, y, width, height } = page.getMediaBox();
        const name = page.node.newExtGState("GSGray", gs);
        const start = ctx.register(ctx.contentStream([
            pushGraphicsState(), setFillingGrayscaleColor(1), rectangle(x, y, width, height), fill(), popGraphicsState(), pushGraphicsState(),
        ]));
        const end = ctx.register(ctx.contentStream([
            popGraphicsState(), pushGraphicsState(), setGraphicsState(name), setFillingGrayscaleColor(0.5), rectangle(x, y, width, height), fill(), popGraphicsState(),
        ]));
        if (!page.node.wrapContentStreams(start, end)) continue;
        if (!page.node.has(PDFName.of("Group"))) page.node.set(PDFName.of("Group"), ctx.obj({ Type: "Group", S: "Transparency", CS: "DeviceRGB" }));
    }
    signal?.throwIfAborted();
    return { bytes: await pdf.save({ objectsPerTick: 100 }), pages: pages.length, reduced: 0 };
}

/* ------------------------------------------------------------------------------------------------
 * Browser helpers (canvas + pdf.js)
 * ---------------------------------------------------------------------------------------------- */

export type RenderedPage = { data: ImageData; width: number; height: number; pageWidth: number; pageHeight: number; dpi: number; reduced: boolean };
type PdfJs = typeof import("pdfjs-dist");
type PdfDoc = Awaited<ReturnType<PdfJs["getDocument"]>["promise"]>;

function maxPixels() {
    if (typeof navigator === "undefined") return 36_000_000;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return ios ? 16_000_000 : 36_000_000;
}

export async function openPdf(bytes: ArrayBuffer, password: string) {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    const assets = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/`;
    const task = pdfjs.getDocument({
        data: new Uint8Array(bytes),
        password: password || undefined,
        cMapUrl: `${assets}cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${assets}standard_fonts/`,
        wasmUrl: `${assets}wasm/`,
        enableXfa: true,
    });
    try {
        const pdf = await task.promise;
        if (pdf.isPureXfa) throw new Error("This is an XFA form. Print or export a regular PDF copy from a PDF viewer first.");
        if (!pdf.numPages) throw new Error("This PDF contains no pages.");
        return { pdf, pdfjs, destroy: () => task.destroy().catch(() => {}) };
    } catch (error) {
        await task.destroy().catch(() => {});
        if (error instanceof Error && error.name === "PasswordException") {
            throw new Error(password ? "The PDF password is incorrect." : "This PDF is password-protected. Enter its password in the settings.");
        }
        throw error;
    }
}

export async function renderPdfPage(pdfjs: PdfJs, pdf: PdfDoc, pageNumber: number, dpi: number, canvas: HTMLCanvasElement, signal?: AbortSignal): Promise<RenderedPage> {
    const page = await pdf.getPage(pageNumber);
    let cancel: (() => void) | undefined;
    const onAbort = () => cancel?.();
    signal?.addEventListener("abort", onAbort);
    try {
        const base = page.getViewport({ scale: 1 });
        const desired = dpi / 72;
        const scale = Math.min(desired, 16384 / Math.max(base.width, base.height), Math.sqrt(maxPixels() / (base.width * base.height)));
        const viewport = page.getViewport({ scale });
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext("2d", { willReadFrequently: true, alpha: false });
        if (!ctx) throw new Error("Your browser could not create a drawing surface for this page.");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const render = page.render({ canvas, viewport, background: "#fff", annotationMode: pdfjs.AnnotationMode.ENABLE });
        cancel = () => render.cancel();
        await render.promise;
        signal?.throwIfAborted();
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        return { data, width: canvas.width, height: canvas.height, pageWidth: base.width, pageHeight: base.height, dpi: scale * 72, reduced: scale < desired - 1e-6 };
    } finally {
        signal?.removeEventListener("abort", onAbort);
        page.cleanup();
    }
}

/** Decodes an image, composites it on white and upscales small images so B&W edges stay smooth. */
export async function loadImagePixels(file: File, mode: BwMode, canvas: HTMLCanvasElement): Promise<RenderedPage> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
        throw new Error("This image format could not be opened. Use JPG, PNG or WebP.");
    }
    try {
        const long = Math.max(bitmap.width, bitmap.height);
        let scale = mode === "bw" && long < 2400 ? Math.min(2, 3000 / long) : 1;
        scale = Math.min(scale, Math.sqrt(maxPixels() / (bitmap.width * bitmap.height)), 16384 / long);
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext("2d", { willReadFrequently: true, alpha: false });
        if (!ctx) throw new Error("Your browser could not create a drawing surface for this image.");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        // Treat the long side as an A4 page to size filters and the PDF page.
        const dpi = clamp(Math.max(canvas.width, canvas.height) / 11.69, 100, 600);
        return { data, width: canvas.width, height: canvas.height, pageWidth: (canvas.width / dpi) * 72, pageHeight: (canvas.height / dpi) * 72, dpi, reduced: scale < 1 };
    } finally {
        bitmap.close();
    }
}

/** Writes processed pixels into a canvas (for preview, PNG/JPEG export). */
export function drawProcessed(processed: Processed, canvas: HTMLCanvasElement) {
    const { width, height } = processed;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true, alpha: false });
    if (!ctx) throw new Error("Your browser could not create a drawing surface.");
    const image = ctx.createImageData(width, height);
    const px = image.data;
    if (processed.kind === "bw") {
        const black = processed.black;
        for (let i = 0, j = 0; i < black.length; i++, j += 4) {
            const v = black[i] ? 0 : 255;
            px[j] = px[j + 1] = px[j + 2] = v; px[j + 3] = 255;
        }
    } else {
        const gray = processed.gray;
        for (let i = 0, j = 0; i < gray.length; i++, j += 4) {
            const v = gray[i];
            px[j] = px[j + 1] = px[j + 2] = v; px[j + 3] = 255;
        }
    }
    ctx.putImageData(image, 0, 0);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg", quality?: number) {
    return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The image could not be encoded."))), type, quality);
    });
}

const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Raster conversion of a whole PDF (bw / gray modes), page by page to keep memory low. */
export async function convertPdfRaster(
    bytes: ArrayBuffer,
    options: BwOptions,
    signal: AbortSignal,
    progress: (page: number, total: number) => void,
    pageNumbers?: number[],
) {
    const { pdf, pdfjs, destroy } = await openPdf(bytes, options.password);
    const canvas = document.createElement("canvas");
    try {
        const output = await PDFDocument.create();
        output.setProducer("mypdf.site Black & White");
        output.setCreator("mypdf.site");
        const targets = pageNumbers?.length
            ? pageNumbers.filter((n) => n >= 1 && n <= pdf.numPages)
            : Array.from({ length: pdf.numPages }, (_, i) => i + 1);
        let reduced = 0;
        for (let i = 0; i < targets.length; i++) {
            signal.throwIfAborted();
            progress(i + 1, targets.length);
            const page = await renderPdfPage(pdfjs, pdf, targets[i], options.dpi, canvas, signal);
            if (page.reduced) reduced++;
            const processed = processPixels(page.data.data, page.width, page.height, page.dpi, options);
            let jpeg: ArrayBuffer | undefined;
            if (processed.kind === "gray" && options.grayFormat === "jpeg") {
                drawProcessed(processed, canvas);
                jpeg = await (await canvasToBlob(canvas, "image/jpeg", options.quality)).arrayBuffer();
            }
            await addProcessedPage(output, processed, page.pageWidth, page.pageHeight, jpeg);
            await nextFrame();
        }
        signal.throwIfAborted();
        return { bytes: await output.save({ objectsPerTick: 20 }), pages: targets.length, reduced };
    } finally {
        canvas.width = canvas.height = 1;
        await destroy();
    }
}

export async function convertImageFile(file: File, options: BwOptions, canvas: HTMLCanvasElement) {
    const mode = options.mode === "vector" ? "gray" : options.mode;
    const effective = { ...options, mode } as BwOptions;
    const page = await loadImagePixels(file, mode, canvas);
    const processed = processPixels(page.data.data, page.width, page.height, page.dpi, effective);
    drawProcessed(processed, canvas);
    const jpeg = processed.kind === "gray" && options.grayFormat === "jpeg";
    const blob = await canvasToBlob(canvas, jpeg ? "image/jpeg" : "image/png", options.quality);
    return { blob, processed, page, ext: jpeg ? "jpg" : "png" };
}
