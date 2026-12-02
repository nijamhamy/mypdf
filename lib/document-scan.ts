export type Point = { x: number; y: number };
export type Corners = [Point, Point, Point, Point];
export type Signature = Point[][];

export const FILTERS = [
    "Original", "Light", "Enhance", "Magic Pro", "No Shadow",
    "B&W", "B&W Eco", "Grayscale", "Blue Ink",
] as const;
export type ScanFilter = typeof FILTERS[number];

export const MAX_SCAN_PAGES = 250;
export const SCAN_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif";

export type ScanPhoto = {
    file: File;
    crop?: Corners | null;
    rotation: number;
    filter: ScanFilter;
    brightness: number;
    contrast: number;
    signature?: Signature;
    signatureX: number;
    signatureY: number;
};

export const fullImage = (): Corners => [
    { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 },
];

export function validCrop(corners: Corners) {
    return corners.every((a, index) => {
        const b = corners[(index + 1) % 4];
        const c = corners[(index + 2) % 4];
        return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 0.002;
    });
}

function canvas(width: number, height: number) {
    const result = document.createElement("canvas");
    result.width = width;
    result.height = height;
    return result;
}

function context(surface: HTMLCanvasElement) {
    const ctx = surface.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable in this browser.");
    return ctx;
}

export async function readPhoto(file: File, maxEdge: number) {
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
        const surface = canvas(Math.max(1, Math.round(image.naturalWidth * scale)), Math.max(1, Math.round(image.naturalHeight * scale)));
        const ctx = context(surface);
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, surface.width, surface.height);
        ctx.drawImage(image, 0, 0, surface.width, surface.height);
        return surface;
    } finally {
        URL.revokeObjectURL(url);
    }
}

function luminance(red: number, green: number, blue: number) {
    return (red * 54 + green * 183 + blue * 19) / 256;
}

export function detectPaper(source: HTMLCanvasElement): Corners | null {
    const scale = Math.min(1, 240 / Math.max(source.width, source.height));
    const width = Math.round(source.width * scale);
    const height = Math.round(source.height * scale);
    if (width < 12 || height < 12) return null;
    const sample = canvas(width, height);
    const ctx = context(sample);
    ctx.drawImage(source, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);
    const gray = new Uint8Array(width * height);
    const border: number[] = [];
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const index = y * width + x;
            const offset = index * 4;
            gray[index] = luminance(data[offset], data[offset + 1], data[offset + 2]);
            if (x === 0 || y === 0 || x === width - 1 || y === height - 1) border.push(gray[index]);
        }
    }
    border.sort((a, b) => a - b);
    const background = border[Math.floor(border.length / 2)];
    const spread = border[Math.floor(border.length * 0.8)] - border[Math.floor(border.length * 0.2)];
    const threshold = Math.max(23, spread * 0.75);
    const queue = new Int32Array(gray.length);
    const mask = gray.map((value) => value >= background + threshold ? 1 : value <= background - threshold ? 2 : 0);
    let best: Corners | null = null;
    let bestSize = gray.length * 0.16;

    for (let start = 0; start < mask.length; start++) {
        const tone = mask[start];
        if (!tone) continue;
        mask[start] = 0;
        queue[0] = start;
        let tail = 1;
        let borderPixels = 0;
        const scores = [-Infinity, -Infinity, -Infinity, -Infinity];
        const corners = fullImage();
        function visit(index: number) {
            if (mask[index] !== tone) return;
            mask[index] = 0;
            queue[tail++] = index;
        }
        for (let head = 0; head < tail; head++) {
            const index = queue[head];
            const x = index % width;
            const y = Math.floor(index / width);
            if (!x || !y || x === width - 1 || y === height - 1) borderPixels++;
            const candidates = [-x - y, x - y, x + y, y - x];
            candidates.forEach((score, corner) => {
                if (score <= scores[corner]) return;
                scores[corner] = score;
                corners[corner] = { x: x / (width - 1), y: y / (height - 1) };
            });
            if (x) visit(index - 1);
            if (x < width - 1) visit(index + 1);
            if (y) visit(index - width);
            if (y < height - 1) visit(index + width);
        }
        if (tail <= bestSize || borderPixels > border.length * 0.2 || !validCrop(corners)) continue;
        const area = corners.reduce((sum, point, index) => {
            const next = corners[(index + 1) % 4];
            return sum + point.x * next.y - point.y * next.x;
        }, 0) / 2;
        const coverage = tail / (area * gray.length);
        if (coverage < 0.55 || coverage > 1.12) continue;
        best = corners;
        bestSize = tail;
    }
    return best;
}

function rectify(source: HTMLCanvasElement, crop: Corners) {
    const [a, b, c, d] = crop.map(({ x, y }) => ({
        x: x * (source.width - 1), y: y * (source.height - 1),
    }));
    const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);
    const width = Math.max(2, Math.round(Math.max(distance(a, b), distance(d, c))) + 1);
    const height = Math.max(2, Math.round(Math.max(distance(a, d), distance(b, c))) + 1);
    const result = canvas(width, height);
    const ctx = context(result);
    const input = new Uint32Array(context(source).getImageData(0, 0, source.width, source.height).data.buffer);
    const image = ctx.createImageData(width, height);
    const output = new Uint32Array(image.data.buffer);
    // Project the four selected corners onto the corners of the output rectangle.
    const dx1 = b.x - c.x, dx2 = d.x - c.x, dx3 = a.x - b.x + c.x - d.x;
    const dy1 = b.y - c.y, dy2 = d.y - c.y, dy3 = a.y - b.y + c.y - d.y;
    const determinant = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(determinant) < 0.001) return source;
    const g = (dx3 * dy2 - dx2 * dy3) / determinant;
    const h = (dx1 * dy3 - dx3 * dy1) / determinant;
    const ax = b.x - a.x + g * b.x, bx = d.x - a.x + h * d.x;
    const ay = b.y - a.y + g * b.y, by = d.y - a.y + h * d.y;
    for (let y = 0; y < height; y++) {
        const v = y / (height - 1);
        for (let x = 0; x < width; x++) {
            const u = x / (width - 1);
            const factor = 1 / (g * u + h * v + 1);
            const sx = Math.max(0, Math.min(source.width - 1, Math.round((ax * u + bx * v + a.x) * factor)));
            const sy = Math.max(0, Math.min(source.height - 1, Math.round((ay * u + by * v + a.y) * factor)));
            output[y * width + x] = input[sy * source.width + sx];
        }
    }
    ctx.putImageData(image, 0, 0);
    return result;
}

function applyFilter(surface: HTMLCanvasElement, filter: ScanFilter, brightness: number, contrast: number) {
    if (filter === "Original" && brightness === 0 && contrast === 0) return;
    const ctx = context(surface);
    const image = ctx.getImageData(0, 0, surface.width, surface.height);
    const { data } = image;
    const local = filter === "Magic Pro" || filter === "No Shadow" || filter === "B&W" ||
        filter === "B&W Eco" || filter === "Blue Ink";
    let paper: Float32Array | undefined;
    const tiles = 24;
    if (local) {
        const sample = canvas(tiles, tiles);
        const sampleCtx = context(sample);
        sampleCtx.drawImage(surface, 0, 0, tiles, tiles);
        const pixels = sampleCtx.getImageData(0, 0, tiles, tiles).data;
        paper = Float32Array.from({ length: tiles * tiles }, (_, index) => {
            const offset = index * 4;
            return luminance(pixels[offset], pixels[offset + 1], pixels[offset + 2]);
        });
    }
    const gain = 1 + contrast / 100;
    const lift = brightness * 2;
    const blueInk = [220, 173, 92];
    for (let y = 0; y < surface.height; y++) {
        const row = Math.max(0, Math.min(tiles - 1, (y + 0.5) / surface.height * tiles - 0.5));
        const top = Math.floor(row);
        const bottom = Math.min(tiles - 1, top + 1);
        for (let x = 0; x < surface.width; x++) {
            const i = (y * surface.width + x) * 4;
            const gray = luminance(data[i], data[i + 1], data[i + 2]);
            let shadow = 0;
            if (paper) {
                const column = Math.max(0, Math.min(tiles - 1, (x + 0.5) / surface.width * tiles - 0.5));
                const left = Math.floor(column);
                const right = Math.min(tiles - 1, left + 1);
                const tl = paper[top * tiles + left], tr = paper[top * tiles + right];
                const bl = paper[bottom * tiles + left], br = paper[bottom * tiles + right];
                const upper = tl + (tr - tl) * (column - left);
                const lower = bl + (br - bl) * (column - left);
                shadow = Math.max(0, 235 - (upper + (lower - upper) * (row - top))) * 0.86;
            }
            for (let channel = 0; channel < 3; channel++) {
                const original = data[i + channel];
                let value = original;
                switch (filter) {
                    case "Light": value = original + 25; break;
                    case "Enhance": value = (original - 145) * 1.32 + 160; break;
                    case "Magic Pro": value = (original + shadow - 160) * 1.55 + 175; break;
                    case "No Shadow": value = original + shadow; break;
                    case "Grayscale": value = gray; break;
                    case "B&W": value = (gray + shadow - 128) * gain + 128 + lift < 179 ? 0 : 255; break;
                    case "B&W Eco": value = (gray + shadow - 128) * gain + 128 + lift < 162 ? 55 : 255; break;
                    case "Blue Ink": {
                        const ink = Math.max(0, Math.min(1, (215 - gray - shadow) / 130));
                        value = 255 - ink * blueInk[channel];
                        break;
                    }
                }
                data[i + channel] = filter === "B&W" || filter === "B&W Eco" ? value : (value - 128) * gain + 128 + lift;
            }
        }
    }
    ctx.putImageData(image, 0, 0);
}

export function drawSignature(ctx: CanvasRenderingContext2D, strokes: Signature, x: number, y: number, width: number, height: number, color = "#14295d", weight = .035) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, height * weight);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const stroke of strokes) {
        if (stroke.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(x + stroke[0].x * width, y + stroke[0].y * height);
        for (const point of stroke.slice(1)) ctx.lineTo(x + point.x * width, y + point.y * height);
        ctx.stroke();
    }
    ctx.restore();
}

export function renderScan(source: HTMLCanvasElement, options: Omit<ScanPhoto, "file"> & { a4: boolean }) {
    const crop = options.crop === undefined ? detectPaper(source) : options.crop;
    const cropped = crop ? rectify(source, crop) : source;
    const sideways = options.rotation % 180 !== 0;
    const width = sideways ? cropped.height : cropped.width;
    const height = sideways ? cropped.width : cropped.height;
    const result = canvas(width, height);
    const ctx = context(result);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(options.rotation * Math.PI / 180);
    ctx.drawImage(cropped, -cropped.width / 2, -cropped.height / 2);
    ctx.restore();
    applyFilter(result, options.filter, options.brightness, options.contrast);

    const pageWidth = options.a4 ? Math.ceil(Math.max(width, height / Math.SQRT2)) : width;
    const pageHeight = options.a4 ? Math.ceil(pageWidth * Math.SQRT2) : height;
    const page = options.a4 ? canvas(pageWidth, pageHeight) : result;
    const pageCtx = options.a4 ? context(page) : ctx;
    if (options.a4) {
        const scale = 0.94;
        pageCtx.fillStyle = "#fff";
        pageCtx.fillRect(0, 0, pageWidth, pageHeight);
        pageCtx.drawImage(result, (pageWidth - width * scale) / 2, (pageHeight - height * scale) / 2, width * scale, height * scale);
    }
    if (options.signature) {
        const sigWidth = pageWidth * 0.26;
        const sigHeight = Math.min(pageHeight * 0.23, sigWidth / 3);
        drawSignature(pageCtx, options.signature, (pageWidth - sigWidth) * options.signatureX, (pageHeight - sigHeight) * options.signatureY, sigWidth, sigHeight);
    }
    return page;
}

export async function buildScanPdf(photos: ScanPhoto[], options: {
    filename: string;
    a4: boolean;
    maxEdge: number;
    signal: AbortSignal;
    onProgress: (completed: number) => void;
}) {
    const { PDFDocument, PageSizes } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    pdf.setTitle(options.filename);
    for (const [index, photo] of photos.entries()) {
        options.signal.throwIfAborted();
        try {
            const image = await readPhoto(photo.file, options.maxEdge);
            options.signal.throwIfAborted();
            const scan = renderScan(image, { ...photo, a4: options.a4 });
            const blob = await new Promise<Blob>((resolve, reject) => {
                scan.toBlob((value) => value ? resolve(value) : reject(new Error("Image encoding failed.")),
                    "image/jpeg", options.maxEdge === 1200 ? 0.76 : 0.88);
            });
            const embedded = await pdf.embedJpg(await blob.arrayBuffer());
            const page = pdf.addPage(options.a4 ? PageSizes.A4 : [embedded.width * 0.5, embedded.height * 0.5]);
            page.drawImage(embedded, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
        } catch (cause) {
            throw new Error(`Could not process "${photo.file.name}". Try replacing it or using the smaller export size.`, { cause });
        }
        options.onProgress(index + 1);
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    options.signal.throwIfAborted();
    return pdf.save();
}
