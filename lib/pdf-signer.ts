import { degrees, PDFDocument, PageSizes, type PDFImage } from "pdf-lib";
import { drawSignature, type Signature } from "./document-scan";

export const SIGN_FONTS = ["Great Vibes", "Caveat", "Dancing Script", "Georgia"] as const;
export type SignFont = typeof SIGN_FONTS[number];
export type SignatureAsset = { png: string; width: number; height: number };
export type SignBox = { x: number; y: number; width: number; height: number };
export type SignViewport = { width: number; height: number; transform: readonly number[] };
export type SignMark = SignBox & { id: string; page: number; asset: SignatureAsset; viewport: SignViewport; opacity: number };
export const MAX_SIGNATURES = 80;

function surface(width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas is unavailable in this browser.");
    return { canvas, ctx };
}

function signatureAsset(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): SignatureAsset {
    const { width, height } = canvas;
    const pixels = ctx.getImageData(0, 0, width, height).data;
    let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (pixels[(y * width + x) * 4 + 3] <= 12) continue;
            minX = Math.min(minX, x); maxX = Math.max(maxX, x);
            minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
    }
    if (maxX < 0) throw new Error("No visible signature was found. Draw more ink or adjust the background removal.");
    const amount = 7;
    const cropped = surface(maxX - minX + 1 + amount * 2, maxY - minY + 1 + amount * 2);
    cropped.ctx.drawImage(canvas, amount - minX, amount - minY);
    return { png: cropped.canvas.toDataURL("image/png"), width: cropped.canvas.width, height: cropped.canvas.height };
}

export function drawnSignature(strokes: Signature, color: string, weight: number) {
    const { canvas, ctx } = surface(900, 300);
    drawSignature(ctx, strokes, 0, 0, canvas.width, canvas.height, color, weight);
    return signatureAsset(canvas, ctx);
}

export async function typedSignature(name: string, font: SignFont, color: string) {
    if (!name.trim()) throw new Error("Enter the name or initials to sign with.");
    const { canvas, ctx } = surface(1200, 350);
    const face = `150px "${font}", Georgia, serif`;
    await document.fonts.load(face, name).catch(() => []);
    ctx.font = face;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.direction = /[\u0590-\u08ff]/.test(name.match(/\p{L}/u)?.[0] ?? "") ? "rtl" : "ltr";
    ctx.fillStyle = color;
    ctx.fillText(name.trim(), canvas.width / 2, canvas.height / 2, canvas.width - 50);
    return signatureAsset(canvas, ctx);
}

export async function readSignaturePhoto(file: File) {
    if (file.size > 20 * 1024 * 1024) throw new Error("Choose a photo under 20 MB.");
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
        const { canvas, ctx } = surface(Math.max(1, Math.round(image.naturalWidth * scale)), Math.max(1, Math.round(image.naturalHeight * scale)));
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas;
    } catch { throw new Error("This photo could not be opened. Choose a JPG, PNG or WebP image."); }
    finally { URL.revokeObjectURL(url); }
}

export function photoSignature(source: HTMLCanvasElement, remove: boolean, threshold: number, recolor?: string) {
    const { canvas, ctx } = surface(source.width, source.height);
    ctx.drawImage(source, 0, 0);
    if (remove || recolor) {
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const channels = recolor ? [1, 3, 5].map((offset) => parseInt(recolor.slice(offset, offset + 2), 16)) : null;
        for (let i = 0; i < image.data.length; i += 4) {
            const pixels = image.data;
            const brightness = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
            const gray = (pixels[i] * 77 + pixels[i + 1] * 150 + pixels[i + 2] * 29) / 256;
            // Saturated blue or red ink should survive even when one channel is bright.
            const tone = Math.min(brightness, gray + 18);
            const alpha = remove ? Math.min(1, Math.max(0, (threshold - tone) / 34)) : 1;
            pixels[i + 3] *= alpha;
            if (channels) {
                [pixels[i], pixels[i + 1], pixels[i + 2]] = channels;
            } else if (alpha > 0 && alpha < 1) {
                for (let color = i; color < i + 3; color++) pixels[color] = (pixels[color] - 255 * (1 - alpha)) / alpha;
            }
        }
        ctx.putImageData(image, 0, 0);
    }
    return signatureAsset(canvas, ctx);
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function signatureBox(viewport: SignViewport, asset: SignatureAsset, requestedWidth: number, x: number, y: number): SignBox {
    const ratio = asset.height * viewport.width / (asset.width * viewport.height);
    const limit = Math.min(.95, .95 / ratio);
    const width = clamp(requestedWidth, Math.min(.02, limit), limit);
    const height = width * ratio;
    return { width, height, x: clamp(x, 0, 1 - width), y: clamp(y, 0, 1 - height) };
}

export function signatureCoordinates(box: SignBox, viewport: SignViewport) {
    const [a, b, c, d, e, f] = viewport.transform;
    const inverse = (x: number, y: number) => {
        const xOffset = x * viewport.width - e;
        const yOffset = y * viewport.height - f;
        const determinant = a * d - b * c;
        return [(d * xOffset - c * yOffset) / determinant, (a * yOffset - b * xOffset) / determinant] as const;
    };
    const [x, y] = inverse(box.x, box.y + box.height);
    const [rightX, rightY] = inverse(box.x + box.width, box.y + box.height);
    const [topX, topY] = inverse(box.x, box.y);
    return {
        x, y, width: Math.hypot(rightX - x, rightY - y), height: Math.hypot(topX - x, topY - y),
        rotation: Math.atan2(rightY - y, rightX - x) * 180 / Math.PI,
    };
}

export async function signPdf(source: ArrayBuffer, marks: SignMark[]) {
    const pdf = await PDFDocument.load(source, { updateMetadata: false });
    const pages = pdf.getPages();
    const images = new Map<string, PDFImage>();
    for (const mark of marks) {
        const page = pages[mark.page];
        if (!page) throw new Error("A signature refers to a page that no longer exists.");
        let image = images.get(mark.asset.png);
        if (!image) {
            image = await pdf.embedPng(mark.asset.png);
            images.set(mark.asset.png, image);
        }
        const { rotation, ...box } = signatureCoordinates(mark, mark.viewport);
        page.drawImage(image, { ...box, rotate: degrees(rotation), opacity: mark.opacity });
    }
    return pdf.save({ updateFieldAppearances: false });
}

export async function signatureOnlyPdf(asset: SignatureAsset) {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage(PageSizes.A4);
    const image = await pdf.embedPng(asset.png);
    const point = image.scaleToFit(page.getWidth() * .7, page.getHeight() * .36);
    page.drawImage(image, { ...point, x: (page.getWidth() - point.width) / 2, y: (page.getHeight() - point.height) / 2 });
    return pdf.save();
}
