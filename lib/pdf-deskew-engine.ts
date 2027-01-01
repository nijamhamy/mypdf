import { PDFDocument } from "pdf-lib";
import { closePdfJsDocument, loadPdfJsDocument, renderPdfPageToCanvas } from "@/lib/pdf-render";

export interface DeskewOptions {
  dpiScale: number; // 1.5 | 2.0 | 2.5
  enhanceContrast: boolean;
  trimDarkBorders: boolean;
  manualOverrideDeg: number | null; // null = auto-detect per page
}

/**
 * Estimates skew angle (-12° to +12°) using horizontal projection-profile variance.
 * Text lines aligned at 0° produce sharp horizontal row peaks & white inter-line valleys (max variance).
 */
export function detectCanvasSkewAngle(sourceCanvas: HTMLCanvasElement): number {
  const probeW = Math.min(360, sourceCanvas.width);
  const ratio = probeW / sourceCanvas.width;
  const probeH = Math.max(80, Math.round(sourceCanvas.height * ratio));

  const small = document.createElement("canvas");
  small.width = probeW;
  small.height = probeH;
  const sctx = small.getContext("2d", { willReadFrequently: true });
  if (!sctx) return 0;
  sctx.fillStyle = "#ffffff";
  sctx.fillRect(0, 0, probeW, probeH);
  sctx.drawImage(sourceCanvas, 0, 0, probeW, probeH);

  const img = sctx.getImageData(0, 0, probeW, probeH).data;
  // Collect dark foreground pixel coordinates (skip 8% outer scanner border)
  const marginX = Math.floor(probeW * 0.08);
  const marginY = Math.floor(probeH * 0.08);
  const pts: Array<[number, number]> = [];
  for (let y = marginY; y < probeH - marginY; y += 2) {
    for (let x = marginX; x < probeW - marginX; x += 2) {
      const idx = (y * probeW + x) * 4;
      const lum = 0.299 * img[idx] + 0.587 * img[idx + 1] + 0.114 * img[idx + 2];
      if (lum < 175) {
        pts.push([x - probeW / 2, y - probeH / 2]);
      }
    }
  }

  if (pts.length < 40) return 0;

  const scoreAngle = (deg: number): number => {
    const rad = (deg * Math.PI) / 180;
    const sin = Math.sin(rad);
    const cos = Math.cos(rad);
    const bins = new Int32Array(probeH + 40);
    const offset = Math.floor(bins.length / 2);

    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i];
      const ry = Math.round(px * sin + py * cos) + offset;
      if (ry >= 0 && ry < bins.length) bins[ry]++;
    }

    let energy = 0;
    for (let i = 0; i < bins.length; i++) {
      const v = bins[i];
      energy += v * v;
    }
    return energy;
  };

  // Coarse search: -12° to +12° in 0.5° steps
  let bestDeg = 0;
  let bestScore = -1;
  for (let deg = -12; deg <= 12; deg += 0.5) {
    const sc = scoreAngle(deg);
    if (sc > bestScore) {
      bestScore = sc;
      bestDeg = deg;
    }
  }

  // Fine search: bestDeg ± 0.6° in 0.1° steps
  let fineBest = bestDeg;
  let fineScore = bestScore;
  for (let deg = bestDeg - 0.6; deg <= bestDeg + 0.6; deg += 0.1) {
    const sc = scoreAngle(deg);
    if (sc > fineScore) {
      fineScore = sc;
      fineBest = deg;
    }
  }

  // Ignore micro-jitter under 0.25°
  if (Math.abs(fineBest) < 0.25) return 0;
  return Number(fineBest.toFixed(1));
}

export function renderStraightenedCanvas(
  source: HTMLCanvasElement,
  angleDeg: number,
  enhanceContrast: boolean,
  trimDarkBorders: boolean
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = source.width;
  out.height = source.height;
  const ctx = out.getContext("2d", { willReadFrequently: true });
  if (!ctx) return source;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out.width, out.height);

  ctx.save();
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  if (enhanceContrast) {
    ctx.filter = "contrast(122%) brightness(105%)";
  }
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
  ctx.restore();

  // Optional clean white frame to mask dark scanner edges (2.5% inset)
  if (trimDarkBorders) {
    const padX = Math.round(out.width * 0.025);
    const padY = Math.round(out.height * 0.025);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, padY);
    ctx.fillRect(0, out.height - padY, out.width, padY);
    ctx.fillRect(0, 0, padX, out.height);
    ctx.fillRect(out.width - padX, 0, padX, out.height);
  }

  return out;
}

export async function deskewPdfBuffer(
  buffer: ArrayBuffer,
  options: DeskewOptions,
  onProgress?: (pct: number, pageNum: number, detectedAngle: number) => void
): Promise<{ pdfBytes: Uint8Array; detectedAngles: number[] }> {
  const srcDoc = await loadPdfJsDocument(buffer);
  try {
    const outDoc = await PDFDocument.create();
    const detectedAngles: number[] = [];

    for (let p = 1; p <= srcDoc.numPages; p++) {
      const pageCanvas = await renderPdfPageToCanvas(srcDoc, p, options.dpiScale);
      const angle =
        options.manualOverrideDeg !== null
          ? options.manualOverrideDeg
          : detectCanvasSkewAngle(pageCanvas);
      detectedAngles.push(angle);

      const cleanCanvas = renderStraightenedCanvas(
        pageCanvas,
        angle,
        options.enhanceContrast,
        options.trimDarkBorders
      );

      const jpegUrl = cleanCanvas.toDataURL("image/jpeg", 0.9);
      const jpegBytes = Uint8Array.from(atob(jpegUrl.split(",")[1]), (c) => c.charCodeAt(0));
      const embedded = await outDoc.embedJpg(jpegBytes);

      const origPage = await srcDoc.getPage(p);
      const vp = origPage.getViewport({ scale: 1 });
      const newPage = outDoc.addPage([vp.width, vp.height]);
      newPage.drawImage(embedded, { x: 0, y: 0, width: vp.width, height: vp.height });

      onProgress?.(Math.round((p / srcDoc.numPages) * 100), p, angle);
    }

    const pdfBytes = await outDoc.save();
    return { pdfBytes, detectedAngles };
  } finally {
    await closePdfJsDocument(srcDoc);
  }
}
