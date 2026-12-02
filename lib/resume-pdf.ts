import { resumeLines, templateFor, type Resume } from "./resume";

export function printableInStandardFonts(resume: Resume) {
    return resumeLines(resume).every(({ text }) => /^[\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/u.test(text));
}

async function imageBytes(url: string) {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 240 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare the photo.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) =>
        value ? resolve(value) : reject(new Error("Could not prepare the photo.")), "image/jpeg", .86));
    return blob.arrayBuffer();
}

export async function buildResumePdf(resume: Resume) {
    const { PDFDocument, PageSizes, StandardFonts, rgb } = await import("pdf-lib");
    if (!printableInStandardFonts(resume)) throw new Error("Use Save as PDF to preserve characters in this resume.");
    const doc = await PDFDocument.create();
    const template = templateFor(resume);
    doc.setTitle(resume.name.trim() ? `${resume.name.trim()} - Resume` : "Resume");
    const body = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const heading = await doc.embedFont(template.font === "serif" ? StandardFonts.TimesRomanBold :
        template.font === "mono" ? StandardFonts.CourierBold : StandardFonts.HelveticaBold);
    const paper = resume.paper === "Letter" ? PageSizes.Letter : PageSizes.A4;
    const [width, height] = paper;
    const margin = 48;
    const contentWidth = width - margin * 2;
    const color = (hex: string) => rgb(...([1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255) as [number, number, number]));
    let page = doc.addPage(paper);
    let y = height - margin;
    const newPage = () => { page = doc.addPage(paper); y = height - margin; };
    const photo = resume.showPhoto && resume.photo ? await doc.embedJpg(await imageBytes(resume.photo)) : null;
    const photoBottom = height - margin - 66;
    if (template.header === "accent") {
        page.drawRectangle({ x: margin, y: y - 2, width: 39, height: 3, color: color(template.accent) });
        y -= 12;
    }
    if (photo) {
        const box = photo.scaleToFit(62, 62);
        page.drawImage(photo, { ...box, x: width - margin - box.width, y: height - margin - box.height });
    }
    const lines = resumeLines(resume);
    for (const [index, line] of lines.entries()) {
        const { style, text } = line;
        const size = style === "name" ? template.nameSize : style === "headline" || style === "section" ? 12 : style === "contact" ? 10 : 10.5;
        const font = style === "name" || style === "section" ? heading : style === "entry" || style === "headline" ? bold : body;
        const leading = (size + 4) * template.spacing;
        const gap = (style === "section" ? 11 : style === "entry" ? 5 : style === "headline" || style === "contact" ? 3 : 0) * template.spacing;
        const indent = style === "bullet" ? 12 : 0;
        const band = style === "section" && template.divider === "band";
        const centered = !photo && template.header === "center" && (style === "name" || style === "headline" || style === "contact");
        if (photo && doc.getPageCount() === 1 && style === "section" && y > photoBottom) y = photoBottom;
        if (y - gap - leading < margin + (style === "section" || (style === "entry" && lines[index + 1]?.style === "meta") ? 22 : 0)) newPage();
        y -= gap;
        const limited = photo && doc.getPageCount() === 1 && y > photoBottom ? 76 : 0;
        const available = contentWidth - indent - limited - (band ? 14 : 0);
        const wrapped: string[] = [];
        let current = "";
        for (const word of text.split(/\s+/)) {
            if (current && font.widthOfTextAtSize(`${current} ${word}`, size) > available) { wrapped.push(current); current = ""; }
            if (font.widthOfTextAtSize(word, size) <= available) { current = current ? `${current} ${word}` : word; continue; }
            for (const letter of word) {
                if (current && font.widthOfTextAtSize(current + letter, size) > available) { wrapped.push(current); current = ""; }
                current += letter;
            }
        }
        if (current) wrapped.push(current);
        wrapped.forEach((part, partIndex) => {
            if (y - leading - (band ? 4 : 0) < margin) newPage();
            if (band) page.drawRectangle({ x: margin, y: y - leading - 2, width: contentWidth, height: leading + 4, color: color(template.accent), opacity: .09 });
            y -= size;
            const ink = color(style === "name" || style === "section" ? template.accent : "#222a32");
            if (style === "bullet" && partIndex === 0) page.drawText("-", { x: margin, y, size, font: body, color: ink });
            const x = centered ? (width - font.widthOfTextAtSize(part, size)) / 2 : margin + indent + (band ? 7 : 0);
            page.drawText(part, { x, y, size, font, color: ink });
            y -= leading - size;
        });
        if (style === "section" && template.divider === "band") y -= 5;
        else if (style === "section" && template.divider !== "plain") {
            page.drawLine({ start: { x: margin, y: y + 2 }, end: { x: template.divider === "short" ? margin + 35 : width - margin, y: y + 2 }, thickness: .6, color: color(template.accent) });
            if (template.divider === "double") page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: .45, color: color(template.accent) });
            y -= 4;
        }
    }
    return new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" });
}

export const RESUME_PRINT = `
.resume-document{--ink:#222a32;--unit:1pt;color:var(--ink);background:#fff;font-family:Arial,"Noto Sans",sans-serif;line-height:calc(1.38 * var(--spacing));font-size:calc(10.5 * var(--unit));overflow-wrap:anywhere}
.resume-document.resume-mini{--unit:.29pt}
.resume-document h3,.resume-document p{margin:0}
.resume-document .resume-name{font-size:calc(var(--name-size) * var(--unit));line-height:1.1;font-weight:700;color:var(--accent);margin-bottom:calc(4 * var(--unit))}
.resume-document[data-font="serif"] :is(.resume-name,.resume-section){font-family:Georgia,"Noto Serif",serif}
.resume-document[data-font="mono"] :is(.resume-name,.resume-section){font-family:"Courier New",monospace}
.resume-document[data-header="center"]:not([data-photo]) :is(.resume-name,.resume-headline,.resume-contact){text-align:center}
.resume-document[data-header="accent"]::before{content:"";display:block;width:calc(39 * var(--unit));height:calc(3 * var(--unit));margin-bottom:calc(9 * var(--unit));background:var(--accent)}
.resume-document .resume-headline{font-size:calc(12 * var(--unit));font-weight:700;margin-bottom:calc(3 * var(--unit))}
.resume-document .resume-contact{font-size:calc(10 * var(--unit));color:#495467}
.resume-document .resume-section{font-size:calc(12 * var(--unit));font-weight:700;color:var(--accent);margin-top:calc(11 * var(--unit) * var(--spacing));margin-bottom:calc(3 * var(--unit));padding-bottom:calc(2 * var(--unit));break-after:avoid}
.resume-document[data-divider="rule"] .resume-section{border-bottom:calc(.6 * var(--unit)) solid var(--accent)}
.resume-document[data-divider="double"] .resume-section{border-bottom:calc(3 * var(--unit)) double var(--accent)}
.resume-document[data-divider="short"] .resume-section::after{content:"";display:block;width:calc(35 * var(--unit));height:calc(.6 * var(--unit));margin-top:calc(2 * var(--unit));background:var(--accent)}
.resume-document[data-divider="band"] .resume-section{padding:calc(3 * var(--unit)) calc(7 * var(--unit));background:color-mix(in srgb,var(--accent) 9%,white)}
.resume-document .resume-entry{font-weight:700;margin-top:calc(5 * var(--unit));break-after:avoid}
.resume-document .resume-meta{color:#495467}
.resume-document .resume-bullet{padding-inline-start:calc(12 * var(--unit));text-indent:calc(-12 * var(--unit))}
.resume-document .resume-photo{float:right;width:60pt;height:60pt;object-fit:contain;margin:0 0 8pt 12pt}
.resume-document .resume-section:first-of-type{clear:both}
`;

export async function printResume(source: HTMLElement, resume: Resume) {
    const tab = window.open("", "_blank", "popup");
    if (!tab) throw new Error("Allow the print window, then try again.");
    tab.opener = null;
    const doc = tab.document;
    doc.title = resume.name || "Resume";
    const css = doc.createElement("style");
    css.textContent = `@page{size:${resume.paper};margin:16mm}html,body{margin:0;background:white;print-color-adjust:exact;-webkit-print-color-adjust:exact}${RESUME_PRINT}`;
    doc.head.append(css);
    doc.body.replaceChildren(doc.importNode(source, true));
    try {
        await Promise.all([doc.fonts.ready, ...Array.from(doc.images, (image) => image.decode())]);
        if (!tab.closed) { tab.focus(); tab.print(); }
    } catch (error) { tab.close(); throw error; }
}
