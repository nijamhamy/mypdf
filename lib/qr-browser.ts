export function qrSvg(svg: SVGSVGElement, size: number) {
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.removeAttribute("class");
    copy.setAttribute("width", String(size));
    copy.setAttribute("height", String(size));
    return new XMLSerializer().serializeToString(copy);
}

export async function qrCanvas(markup: string, size: number) {
    const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Image export is unavailable in this browser.");
        ctx.drawImage(image, 0, 0, size, size);
        return { canvas, ctx };
    } finally { URL.revokeObjectURL(url); }
}

export async function checkQr(markup: string, payload: string, size: number) {
    const [{ default: scan }, { ctx }] = await Promise.all([import("jsqr"), qrCanvas(markup, size)]);
    return scan(ctx.getImageData(0, 0, size, size).data, size, size, { inversionAttempts: "dontInvert" })?.data === payload;
}
