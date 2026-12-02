import { formatRate, moneyFormatter, summaryRows, type Invoice, type InvoiceTotals, type Party } from "./invoice";
import { findInvoiceTemplate, stampText } from "./invoice-templates";

const face = '"Noto Sans", "Noto Sans Tamil", "Noto Sans Arabic", "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif';
const gray = "#475569";
const dark = "#172033";
type Draw = (ctx: CanvasRenderingContext2D) => void;

export function invoicePageSize(paper: Invoice["paper"]) {
    return paper === "Letter" ? [612, 792] as const : [595.28, 841.89] as const;
}

function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number,
    options: { bold?: boolean; color?: string; right?: boolean; max?: number } = {}) {
    if (!text) return;
    ctx.font = `${options.bold ? 700 : 400} ${size}px ${face}`;
    ctx.textBaseline = "top";
    ctx.textAlign = options.right ? "right" : "left";
    ctx.direction = /[\u0590-\u08ff]/.test(text.match(/\p{L}/u)?.[0] ?? "") ? "rtl" : "ltr";
    ctx.fillStyle = options.color ?? dark;
    if (options.max) ctx.fillText(text, x, y, options.max);
    else ctx.fillText(text, x, y);
}

function background(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
}

function wrap(ctx: CanvasRenderingContext2D, input: string, width: number, size: number) {
    ctx.font = `400 ${size}px ${face}`;
    const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
    return input.split(/\r?\n/).flatMap((paragraph) => {
        if (!paragraph.trim()) return [""];
        const wrapped: string[] = [];
        let line = "";
        for (const word of paragraph.trim().split(/\s+/)) {
            if (line && ctx.measureText(`${line} ${word}`).width > width) { wrapped.push(line); line = ""; }
            if (ctx.measureText(word).width <= width) {
                line = line ? `${line} ${word}` : word;
                continue;
            }
            const chars = segmenter ? Array.from(segmenter.segment(word), (entry) => entry.segment) : Array.from(word);
            for (const char of chars) {
                if (line && ctx.measureText(line + char).width > width) { wrapped.push(line); line = ""; }
                line += char;
            }
        }
        if (line) wrapped.push(line);
        return wrapped;
    });
}

async function decodeLogo(src: string) {
    if (!src) return null;
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
}

export async function planInvoice(invoice: Invoice, totals: InvoiceTotals) {
    const [width, height] = invoicePageSize(invoice.paper);
    const margin = 35;
    const right = width - margin;
    const inner = right - margin;
    const bottom = height - 47;
    const measure = document.createElement("canvas").getContext("2d");
    if (!measure) throw new Error("Canvas rendering is unavailable in this browser.");
    const logo = await decodeLogo(invoice.logo);
    const template = findInvoiceTemplate(invoice.template);
    const layout = template?.layout;
    const tint = template?.tint ?? "#eef2f7";
    const stamp = stampText(invoice.stamp, totals.total, totals.paid, totals.balance);
    const filled = layout === "studio" || layout === "executive" || (!layout && invoice.theme === "bold");
    await document.fonts.ready;
    const money = moneyFormatter(invoice.currency, invoice.locale);
    const date = new Intl.DateTimeFormat(invoice.locale, { dateStyle: "medium", timeZone: "UTC" });
    const formatDate = (value: string) => value ? date.format(new Date(`${value}T00:00:00Z`)) : "—";
    const pages: Draw[][] = [];
    let page: Draw[] = [];
    let y = 0;

    function nextPage() {
        const first = !pages.length;
        page = [];
        pages.push(page);
        y = first ? (stamp ? 169 : 137) : 89;
        page.push((ctx) => {
            background(ctx, 0, 0, width, height, "#ffffff");
            if (filled) background(ctx, 0, 0, width, first ? 108 : 70, invoice.accent);
            if (layout === "ledger" || (!layout && invoice.theme === "classic")) background(ctx, 0, 0, width, 8, invoice.accent);
            if (layout === "sidebar") background(ctx, 0, 0, 13, height, invoice.accent);
            if (layout === "letterhead" || layout === "signature") background(ctx, margin, first ? 95 : 66, inner, layout === "signature" ? 1 : 3, invoice.accent);
            if (layout === "frame") {
                ctx.strokeStyle = invoice.accent;
                ctx.lineWidth = 1;
                ctx.strokeRect(17, 17, width - 34, height - 34);
            }
            if (layout === "ribbon") {
                ctx.fillStyle = invoice.accent;
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(190, 0); ctx.lineTo(162, 16); ctx.lineTo(0, 16); ctx.fill();
            }
            if (layout === "editorial") background(ctx, margin, first ? 83 : 62, 78, 2, invoice.accent);
            if (layout === "grid") {
                for (let column = 0; column < 8; column++) background(ctx, margin + column * 14, 10, 9, 4, invoice.accent);
            }
            if (layout === "executive") background(ctx, 0, first ? 101 : 66, width, 4, "#ffffff");
            const headingColor = filled ? "#ffffff" : invoice.accent;
            const hasLogo = first && logo;
            if (hasLogo) {
                const scale = Math.min(102 / logo.naturalWidth, 53 / logo.naturalHeight);
                if (filled) background(ctx, margin - 4, 24, 110, 61, "#fff");
                ctx.drawImage(logo, margin, 28, logo.naturalWidth * scale, logo.naturalHeight * scale);
            }
            drawText(ctx, "INVOICE", hasLogo ? margin + 124 : margin, first ? 31 : 23, first ? 30 : 19, { bold: true, color: headingColor });
            drawText(ctx, invoice.number ? `#${invoice.number}` : "Invoice", right, first ? 34 : 24, 13,
                { right: true, bold: true, color: headingColor, max: inner * .38 });
            if (first && invoice.reference) drawText(ctx, `Reference: ${invoice.reference}`, right, 56, 10,
                { right: true, color: filled ? "#ffffff" : gray, max: inner * .45 });
            if (first) {
                drawText(ctx, `Issued: ${formatDate(invoice.issued)}`, margin, 113, 11, { color: gray, max: inner * .49 });
                drawText(ctx, `Due: ${formatDate(invoice.due)}`, right, 113, 11, { color: gray, right: true, max: inner * .49 });
                if (stamp) {
                    const color = stamp === "PAID" ? "#166534" : stamp === "UNPAID" ? "#a6192e" : "#854d0e";
                    const stampWidth = stamp === "PARTIALLY PAID" ? 116 : 76;
                    const start = right - stampWidth;
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(start, 135, stampWidth, 23);
                    drawText(ctx, stamp, start + 8, 141, 11, { bold: true, color, max: stampWidth - 16 });
                }
            }
        });
    }

    function reserve(required: number) {
        if (y + required <= bottom) return false;
        nextPage();
        return true;
    }

    function partyLines(party: Party) {
        return [party.name, party.address, party.email, party.phone, party.taxId && `Tax ID: ${party.taxId}`]
            .filter(Boolean).flatMap((value) => wrap(measure!, value, inner / 2 - 24, 10));
    }

    nextPage();
    const parties = [{ label: "From", lines: partyLines(invoice.seller) }, { label: "Bill to", lines: partyLines(invoice.buyer) }];
    for (let offset = 0; offset < Math.max(1, ...parties.map(({ lines }) => lines.length)); offset += 28) {
        const segment = parties.map(({ label, lines }) => ({ label, lines: lines.slice(offset, offset + 28) }));
        const blockHeight = 31 + Math.max(1, ...segment.map(({ lines }) => lines.length)) * 13;
        reserve(blockHeight + 15);
        const top = y;
        page.push((ctx) => segment.forEach(({ label, lines }, index) => {
            const x = margin + index * (inner / 2 + 5);
            background(ctx, x, top, inner / 2 - 5, blockHeight, "#f1f5f9");
            drawText(ctx, offset ? `${label} (continued)` : label, x + 10, top + 9, 11, { bold: true, color: invoice.accent });
            lines.forEach((line, i) => drawText(ctx, line, x + 10, top + 25 + i * 13, 10, { bold: i === 0 && offset === 0, max: inner / 2 - 24 }));
        }));
        y += blockHeight + 15;
    }

    const col = [margin + 8, margin + inner * .50, margin + inner * .68, margin + inner * .79, right - 8];
    const darkTable = layout === "executive" || layout === "sidebar" || layout === "studio";
    const ruledTable = layout === "editorial" || layout === "signature" || layout === "letterhead";
    const gridTable = layout === "grid" || layout === "frame";
    function tableHeading() {
        const top = y;
        page.push((ctx) => {
            if (!ruledTable) background(ctx, margin, top, inner, 28, darkTable ? invoice.accent : tint);
            background(ctx, margin, top + 27, inner, 1, darkTable || ruledTable ? invoice.accent : "#dbe3ed");
            ["DESCRIPTION", "QTY", `PRICE · ${invoice.currency}`, invoice.taxMode === "none" ? "" : "TAX %", "AMOUNT"].forEach((text, i) =>
                drawText(ctx, text, col[i], top + 9, 8.5, { bold: true, color: darkTable ? "#fff" : dark, right: i > 0, max: i ? inner * .16 : inner * .36 }));
        });
        y += 28;
    }

    reserve(60);
    tableHeading();
    for (const [index, line] of totals.lines.entries()) {
        const itemName = line.item.description.trim() || `Item ${index + 1}`;
        const discount = line.discount + line.invoiceDiscount;
        const description = wrap(measure, discount ? `${itemName}\nDiscount: ${money(discount)}` : itemName, inner * .36, 10);
        for (let offset = 0; offset < description.length; offset += 28) {
            const lines = description.slice(offset, offset + 28);
            const rowHeight = Math.max(30, lines.length * 13 + 14);
            if (reserve(rowHeight + 28)) tableHeading();
            const top = y;
            page.push((ctx) => {
                if (!ruledTable && index % 2 === 0) background(ctx, margin, top, inner, rowHeight, "#f8fafc");
                background(ctx, margin, top + rowHeight - .65, inner, .65, "#e2e8f0");
                if (gridTable) {
                    const boundaries = [margin, margin + inner * .39, ...col.slice(1, 4).map((x) => x + 4), right];
                    boundaries.forEach((x) => background(ctx, x, top, .65, rowHeight, "#e2e8f0"));
                }
                lines.forEach((text, i) => drawText(ctx, text, col[0], top + 8 + i * 13, 10, { max: inner * .37 }));
                if (offset) return;
                const values = [`${line.item.quantity || "0"} ${line.item.unit}`.trim(), line.item.price || "0",
                    invoice.taxMode === "none" ? "" : `${formatRate(line.taxRate, invoice.locale)}%`, money(line.total)];
                values.forEach((value, i) => drawText(ctx, value, col[i + 1], top + 8, 9.5,
                    { right: true, bold: i === 3, max: inner * (i === 3 ? .18 : .14) }));
            });
            y += rowHeight;
        }
    }

    y += 16;
    const summaryWidth = inner * .58;
    for (const row of summaryRows(invoice, totals)) {
        const balance = row.label === "Balance due";
        const lineHeight = balance ? 34 : row.strong ? 28 : 21;
        reserve(lineHeight);
        const top = y;
        page.push((ctx) => {
            if (row.strong) background(ctx, right - summaryWidth, top, summaryWidth, lineHeight, balance ? invoice.accent : tint);
            const offset = balance ? 9 : 6;
            drawText(ctx, row.label, right - summaryWidth + 9, top + offset, row.strong ? 12 : 10,
                { bold: row.strong, color: balance ? "#fff" : row.strong ? invoice.accent : gray, max: summaryWidth * .52 });
            drawText(ctx, money(row.value), right - 9, top + offset, row.strong ? 12 : 10,
                { bold: row.strong, color: balance ? "#fff" : dark, right: true, max: summaryWidth * .45 });
        });
        y += lineHeight;
    }

    for (const [label, value] of [["Payment instructions", invoice.payment], ["Notes and terms", invoice.notes]]) {
        if (!value.trim()) continue;
        const lines = wrap(measure, value, inner, 10.5);
        y += 15;
        reserve(35);
        const heading = (continued: boolean) => {
            const top = y;
            page.push((ctx) => drawText(ctx, continued ? `${label} (continued)` : label, margin, top, 12, { bold: true, color: invoice.accent }));
            y += 20;
        };
        heading(false);
        for (const line of lines) {
            if (reserve(15)) heading(true);
            const top = y;
            page.push((ctx) => drawText(ctx, line, margin, top, 10.5, { max: inner }));
            y += 14;
        }
    }

    function paint(canvas: HTMLCanvasElement, index: number, scale = 1) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Invoice rendering is unavailable in this browser.");
        ctx.scale(canvas.width / width, canvas.height / height);
        for (const draw of pages[index]) draw(ctx);
        background(ctx, margin, height - 35, inner, 1, "#e2e8f0");
        drawText(ctx, invoice.number, margin, height - 26, 9, { color: gray, max: inner * .6 });
        drawText(ctx, `${index + 1} / ${pages.length}`, right, height - 26, 9, { color: gray, right: true });
    }

    return { width, height, pages: pages.length, paint };
}

export type InvoicePlan = Awaited<ReturnType<typeof planInvoice>>;

function encode(canvas: HTMLCanvasElement) {
    return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The invoice page could not be encoded.")), "image/png");
    });
}

export async function renderInvoiceFile(plan: InvoicePlan, format: "pdf" | "png", stem: string) {
    const canvas = document.createElement("canvas");
    if (format === "pdf") {
        const { PDFDocument } = await import("pdf-lib");
        const pdf = await PDFDocument.create();
        pdf.setTitle(stem);
        for (let index = 0; index < plan.pages; index++) {
            plan.paint(canvas, index, 2.5);
            const png = await pdf.embedPng(await (await encode(canvas)).arrayBuffer());
            const page = pdf.addPage([plan.width, plan.height]);
            page.drawImage(png, { x: 0, y: 0, width: plan.width, height: plan.height });
        }
        return { blob: new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" }), extension: "pdf" };
    }
    if (plan.pages === 1) {
        plan.paint(canvas, 0, 300 / 72);
        return { blob: await encode(canvas), extension: "png" };
    }
    const { default: JSZip } = await import("jszip");
    const archive = new JSZip();
    for (let index = 0; index < plan.pages; index++) {
        plan.paint(canvas, index, 300 / 72);
        archive.file(`${stem}-${index + 1}.png`, new Uint8Array(await (await encode(canvas)).arrayBuffer()));
    }
    return { blob: await archive.generateAsync({ type: "blob" }), extension: "zip" };
}
