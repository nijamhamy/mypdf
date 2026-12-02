import { dimensions, fontUrl, layoutText, MAX_PROJECT_BYTES, parseProject, type Certificate, type Font } from "./certificate";

const CACHE_KEY = "certificate-maker";

function openStore() {
    return new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("mypdf-designs", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("drafts");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export async function localDraft(project?: unknown, cacheKey = CACHE_KEY) {
    const db = await openStore();
    try {
        return await new Promise<unknown>((resolve, reject) => {
            const tx = db.transaction("drafts", project ? "readwrite" : "readonly");
            const store = tx.objectStore("drafts");
            const request = project ? store.put(project, cacheKey) : store.get(cacheKey);
            tx.oncomplete = () => resolve(request.result);
            tx.onabort = tx.onerror = () => reject(tx.error ?? new Error("Browser storage is unavailable."));
        });
    } finally {
        db.close();
    }
}

export function downloadFile(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function fileStem(title: string) {
    return title.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").replace(/[. ]+$/, "") || "certificate";
}

export async function importCertificate(file: File) {
    if (file.size > MAX_PROJECT_BYTES) throw new Error("This project exceeds the 24 MB import limit.");
    return parseProject(JSON.parse(await file.text()));
}

export function projectFile(project: Certificate) {
    const blob = new Blob([JSON.stringify(project)], { type: "application/json" });
    if (blob.size > MAX_PROJECT_BYTES) throw new Error("Remove some large images before saving the project.");
    return blob;
}

function dataUrl(blob: Blob) {
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

export async function readCertificateImage(file: File) {
    if (!/\.(png|jpe?g|webp)$/i.test(file.name) && !/^image\/(png|jpeg|webp)$/.test(file.type)) {
        throw new Error("Choose a PNG, JPG or WebP image.");
    }
    if (file.size > 16 * 1024 * 1024) throw new Error("Choose an image under 16 MB.");
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Image editing is unavailable.");
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const src = canvas.toDataURL("image/webp", 0.88);
        if (src.length > 6_000_000) throw new Error("This image is too large for the project.");
        return { src, ratio: image.naturalWidth / image.naturalHeight };
    } finally {
        URL.revokeObjectURL(url);
    }
}

const assets = new Map<string, Promise<string>>();

function embeddedFont(url: string) {
    const cached = assets.get(url);
    if (cached) return cached;
    const request = fetch(url).then((response) => {
        if (!response.ok) throw new Error("A certificate font could not be loaded.");
        return response.blob();
    }).then(dataUrl).catch((error) => {
        assets.delete(url);
        throw error;
    });
    assets.set(url, request);
    return request;
}

function covers(range: string, chars: Set<number>) {
    return range.split(",").some((part) => {
        const [start, end] = part.trim().slice(2).split("-");
        const from = parseInt(start.replace(/\?/g, "0"), 16);
        const to = parseInt(end ?? start.replace(/\?/g, "F"), 16);
        return [...chars].some((code) => code >= from && code <= to);
    });
}

async function portableFonts(project: Certificate) {
    const charsByFont = new Map<Font, Set<number>>();
    for (const layer of project.layers) {
        if (layer.type !== "text" || layer.font === "System") continue;
        const points = charsByFont.get(layer.font) ?? new Set<number>();
        for (const character of layer.text) points.add(character.codePointAt(0)!);
        charsByFont.set(layer.font, points);
    }
    if (!charsByFont.size) return "";
    const response = await fetch(fontUrl([...charsByFont.keys()]));
    if (!response.ok) throw new Error("The certificate fonts could not be loaded. Try exporting again when online.");
    const stylesheet = await response.text();
    const faces = [...stylesheet.matchAll(/@font-face\s*\{([^}]+)\}/g)];
    return (await Promise.all(faces.map(async ([, rule]) => {
        const family = rule.match(/font-family:\s*['"]([^'"]+)['"]/)?.[1] as Font;
        const source = rule.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/)?.[1];
        const weight = rule.match(/font-weight:\s*([\d ]+);/)?.[1] ?? "400";
        const range = rule.match(/unicode-range:\s*([Uu+?0-9A-Fa-f,\s-]+);/)?.[1];
        const chars = charsByFont.get(family);
        if (!source || !chars || (range && !covers(range, chars))) return "";
        return `@font-face{font-family:"${family}";font-weight:${weight};src:url("${await embeddedFont(source)}");${range ? `unicode-range:${range};` : ""}}`;
    }))).join("\n");
}

export async function standaloneSvg(svg: SVGSVGElement, project: Certificate) {
    const fonts = await portableFonts(project);
    await document.fonts.ready;
    layoutText(svg);
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.querySelectorAll("[data-editor-only]").forEach((node) => node.remove());
    const { width, height } = dimensions(project.paper, project.orientation);
    copy.removeAttribute("class");
    copy.setAttribute("width", String(width));
    copy.setAttribute("height", String(height));
    if (fonts) {
        const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
        style.textContent = fonts;
        copy.prepend(style);
    }
    return new XMLSerializer().serializeToString(copy);
}

export async function pngFromSvg(svg: string, project: Certificate) {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const { mmWidth, mmHeight } = dimensions(project.paper, project.orientation);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(mmWidth / 25.4 * 300);
        canvas.height = Math.round(mmHeight / 25.4 * 300);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("PNG export is unavailable.");
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG encoding failed.")), "image/png");
        });
    } finally {
        URL.revokeObjectURL(url);
    }
}

export function printCertificate(svg: SVGSVGElement, project: Certificate) {
    // A separate print document lets the browser shape every script and preserve vector artwork.
    const popup = window.open("", "_blank", "popup");
    if (!popup) throw new Error("Allow the print window to open, then try again.");
    popup.opener = null;
    const { mmWidth, mmHeight } = dimensions(project.paper, project.orientation);
    popup.document.title = fileStem(project.title);
    popup.document.body.textContent = "Preparing certificate…";
    return standaloneSvg(svg, project).then(async (markup) => {
        if (popup.closed) return;
        const doc = popup.document;
        const style = doc.createElement("style");
        style.textContent = `@page{size:${mmWidth}mm ${mmHeight}mm;margin:0}html,body{margin:0;padding:0}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}svg{display:block;width:${mmWidth}mm;height:${mmHeight}mm}`;
        doc.head.append(style);
        const artwork = new DOMParser().parseFromString(markup, "image/svg+xml").documentElement;
        doc.body.replaceChildren(doc.importNode(artwork, true));
        // Trigger layout before waiting for the fonts the print document actually uses.
        doc.body.getBoundingClientRect();
        await Promise.all([doc.fonts.ready, ...project.layers.flatMap((layer) => {
            if (layer.type !== "image") return [];
            const image = doc.createElement("img");
            image.src = layer.src;
            return [image.decode()];
        })]);
        if (!popup.closed) {
            popup.focus();
            popup.print();
        }
    }).catch((error) => { popup.close(); throw error; });
}
