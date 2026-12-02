import { DEFAULT_QR_STYLE, qrMatrix } from "./qr-code";

export const FONTS = {
    "Playfair Display": "English · serif",
    "Cinzel": "English · engraved",
    "Cormorant Garamond": "English · classic",
    "Great Vibes": "English · script",
    "Montserrat": "English · sans serif",
    "Noto Sans Tamil": "தமிழ் · sans",
    "Noto Serif Tamil": "தமிழ் · serif",
    "Catamaran": "தமிழ் · modern",
    "Amiri": "العربية · calligraphic",
    "Noto Sans Arabic": "العربية · sans",
    "Noto Sans Devanagari": "हिन्दी · sans",
    "Noto Serif Devanagari": "हिन्दी · serif",
    "Noto Sans Bengali": "বাংলা",
    "Noto Sans SC": "简体中文",
    "Noto Sans JP": "日本語",
    "Noto Sans KR": "한국어",
    "Noto Sans Hebrew": "עברית",
    "Noto Nastaliq Urdu": "اردو",
    "Noto Sans Thai": "ไทย",
    "Noto Sans": "Latin · Greek · Cyrillic",
    "System": "Device fonts · other scripts",
} as const;

export type Font = keyof typeof FONTS;
export type Shape = "rectangle" | "ellipse" | "line" | "star" | "seal";
export type Motif = "classic" | "modern" | "botanical" | "deco" | "academic" | "ribbon" | "minimal" | "geometric" | "arch" | "formal";
export type Orientation = "landscape" | "portrait";
export type Paper = "A4" | "Letter";

type BaseLayer = { id: string; name: string; x: number; y: number; rotation: number; opacity: number; locked: boolean };
export type TextLayer = BaseLayer & {
    type: "text"; text: string; font: Font; size: number; color: string;
    width: number; weight: 400 | 700; italic: boolean; align: "left" | "center" | "right"; direction: "auto" | "ltr" | "rtl";
};
export type ShapeLayer = BaseLayer & { type: "shape"; shape: Shape; width: number; height: number; fill: string; stroke: string; strokeWidth: number };
export type PhotoLayer = BaseLayer & { type: "image"; src: string; width: number; height: number; fit: "contain" | "cover" };
export type QrLayer = BaseLayer & { type: "qr"; payload: string; width: number };
export type Layer = TextLayer | ShapeLayer | PhotoLayer | QrLayer;
export type Certificate = {
    version: 1; title: string; orientation: Orientation; paper: Paper;
    background: string; ink: string; accent: string; motif: Motif | "none"; layers: Layer[];
};

const designs: [string, Motif, string, string, string, Font, string][] = [
    ["Gilded Honors", "classic", "#fff9eb", "#27243b", "#ac7928", "Cinzel", "Certificate of Achievement"],
    ["Crimson Academy", "academic", "#fffdf8", "#42212a", "#a03042", "Cormorant Garamond", "Certificate of Excellence"],
    ["Verdant Laurel", "botanical", "#f4f9ee", "#193b2c", "#50754e", "Playfair Display", "Certificate of Appreciation"],
    ["Blue Column", "modern", "#eef6ff", "#10294a", "#447db1", "Montserrat", "Certificate of Completion"],
    ["Copper Deco", "deco", "#fff4e8", "#3c221c", "#a64725", "Cinzel", "Outstanding Contribution"],
    ["Rose Arch", "arch", "#fff3f4", "#5d253f", "#ae5972", "Playfair Display", "Certificate of Recognition"],
    ["Onyx Distinction", "formal", "#171923", "#fff2d8", "#dbad67", "Cinzel", "Award of Distinction"],
    ["Ocean Ribbon", "ribbon", "#effafa", "#14394b", "#278a91", "Montserrat", "Certificate of Participation"],
    ["Ivory Citation", "minimal", "#fffef9", "#272e35", "#807257", "Cormorant Garamond", "Certificate of Merit"],
    ["Violet Facets", "geometric", "#f8f2ff", "#3a205f", "#895cc1", "Montserrat", "Innovation Award"],
    ["Saffron Honors", "academic", "#fff6e4", "#593011", "#b36518", "Playfair Display", "Certificate of Achievement"],
    ["Juniper Fellowship", "formal", "#eaf5ef", "#173d32", "#397760", "Cinzel", "Certificate of Fellowship"],
    ["Indigo Merit", "classic", "#f1f2ff", "#252856", "#585dab", "Cormorant Garamond", "Certificate of Merit"],
    ["Peach Milestone", "modern", "#fff2e9", "#632b21", "#c65b43", "Montserrat", "Milestone Award"],
    ["Jade Workshop", "geometric", "#eff8f5", "#204a40", "#448c77", "Noto Sans", "Workshop Completion"],
    ["Plum Commendation", "deco", "#f9eef7", "#4d214d", "#97527d", "Cinzel", "Letter of Commendation"],
    ["Skyline Service", "minimal", "#f1f7ff", "#1a3559", "#5182b4", "Montserrat", "Award for Service"],
    ["Amber Ribbon", "ribbon", "#fff6e9", "#522d19", "#bb742b", "Playfair Display", "Certificate of Appreciation"],
    ["Pine and Paper", "botanical", "#eff2e6", "#244131", "#61764c", "Cormorant Garamond", "Volunteer Recognition"],
    ["Ivory Pavilion", "arch", "#faf5eb", "#4b3928", "#a89161", "Cinzel", "Certificate of Membership"],
    ["Tamil Heritage", "classic", "#fff3d9", "#5a2d19", "#b7712c", "Noto Serif Tamil", "பாராட்டுச் சான்றிதழ்"],
    ["Arabic Manuscript", "arch", "#f0f6ed", "#1d4a38", "#8b793b", "Amiri", "شهادة تقدير"],
    ["Hindi Achievement", "botanical", "#fff1e5", "#5c281b", "#b85f36", "Noto Serif Devanagari", "प्रशंसा प्रमाणपत्र"],
    ["Midnight Ceremony", "deco", "#202241", "#fff6e0", "#c9a978", "Cinzel", "Ceremony of Excellence"],
    ["Pearl Graduate", "academic", "#fbfcff", "#2b3654", "#6c83b4", "Playfair Display", "Graduation Certificate"],
];

export const TEMPLATES = designs.flatMap(([name, motif, background, ink, accent, font, heading], index) =>
    (["landscape", "portrait"] as const).map((orientation) => ({
        id: `${index}-${orientation}`, name, motif, background, ink, accent, font, heading, orientation,
    })));

export type Template = typeof TEMPLATES[number];
export const MOTIFS = ["none", "classic", "modern", "botanical", "deco", "academic", "ribbon", "minimal", "geometric", "arch", "formal"] as const;
export const SHAPES: Shape[] = ["rectangle", "ellipse", "line", "star", "seal"];
export const MAX_LAYERS = 80;
export const MAX_PROJECT_BYTES = 24 * 1024 * 1024;

export function dimensions(paper: Paper, orientation: Orientation) {
    const [mmWidth, mmHeight] = paper === "A4" ? [210, 297] : [215.9, 279.4];
    const [w, h] = orientation === "portrait" ? [mmWidth, mmHeight] : [mmHeight, mmWidth];
    return { width: w * 4, height: h * 4, mmWidth: w, mmHeight: h };
}

export function baseLayer(id: string, name: string): BaseLayer {
    return { id, name, x: 50, y: 50, rotation: 0, opacity: 100, locked: false };
}

export function textLayer(id: string, name = "Text"): TextLayer {
    return { ...baseLayer(id, name), type: "text", text: "Your text", font: "Playfair Display", size: 44, color: "#26233a",
        width: 80, weight: 400, italic: false, align: "center", direction: "auto" };
}

export function fromTemplate(template: Template): Certificate {
    const { name, orientation, motif, background, ink, accent, font, heading } = template;
    const arabic = font === "Amiri";
    const tamil = font === "Noto Serif Tamil";
    const hindi = font === "Noto Serif Devanagari";
    const localized = arabic || tamil || hindi;
    const strings = arabic ? ["تُمنح هذه الشهادة إلى", "اسم المستلم", "تقديراً للإنجاز المتميز والتفاني", "التاريخ", "التوقيع"]
        : tamil ? ["இச்சான்றிதழ் வழங்கப்படுபவர்", "பெறுநர் பெயர்", "சிறப்பான சாதனையையும் அர்ப்பணிப்பையும் பாராட்டி", "தேதி", "கையொப்பம்"]
        : hindi ? ["यह प्रमाणपत्र प्रदान किया जाता है", "प्राप्तकर्ता का नाम", "उत्कृष्ट उपलब्धि और समर्पण के लिए", "दिनांक", "हस्ताक्षर"]
        : ["This certificate is presented to", "Recipient Name", "In recognition of outstanding achievement and dedication.", "Date", "Authorized signature"];
    const portrait = orientation === "portrait";
    const modern = motif === "modern";
    const x = modern ? 54 : 50;
    const makeText = (id: string, label: string, text: string, y: number, size: number, selectedFont = font): TextLayer => ({
        ...textLayer(id, label), x, y, text, size, font: selectedFont, color: ink, direction: arabic ? "rtl" : "auto",
    });
    const body = localized ? font : "Noto Sans";
    const recipientFont = localized ? font : motif === "academic" || motif === "classic" ? "Great Vibes" : "Cormorant Garamond";
    const headingY = portrait ? 29 : 26;
    const recipientY = portrait ? 48 : 51;
    const footerY = portrait ? 77 : 79;
    const layers: Layer[] = [
        { ...makeText("heading", "Title", heading, headingY, portrait ? 54 : 62), weight: font === "Great Vibes" ? 400 : 700 },
        makeText("intro", "Presented to", strings[0], portrait ? 39 : 39, 23, body),
        { ...makeText("recipient", "Recipient name", strings[1], recipientY, portrait ? 68 : 78, recipientFont), color: accent },
        makeText("reason", "Award description", strings[2], portrait ? 59 : 64, 25, body),
        ...([["date", strings[3], 30], ["issuer", strings[4], 70]] as const).flatMap(([id, label, at]): Layer[] => [
            { ...baseLayer(`${id}-line`, `${label} line`), type: "shape", shape: "line", x: at, y: footerY,
                width: 22, height: 2, fill: "none", stroke: accent, strokeWidth: 1.5 },
            { ...makeText(id, label, label, footerY + 4, 19, body), x: at, width: 28 },
        ]),
    ];
    return { version: 1, title: name, orientation, paper: "A4", background, ink, accent, motif, layers };
}

export function fontStack(font: Font) {
    const system = '"Noto Sans", "Arial Unicode MS", "Segoe UI", Arial, sans-serif';
    return font === "System" ? system : `"${font}", ${system}`;
}

export function fontUrl(families: Font[]) {
    const url = new URL("https://fonts.googleapis.com/css2");
    for (const family of new Set(families)) {
        if (family !== "System") url.searchParams.append("family", family === "Great Vibes" ? family : `${family}:wght@400;700`);
    }
    url.searchParams.set("display", "swap");
    return url.href;
}

export function layoutText(svg: SVGSVGElement) {
    svg.querySelectorAll<SVGTSpanElement>("tspan[data-max-width]").forEach((line) => {
        line.removeAttribute("textLength");
        line.removeAttribute("lengthAdjust");
        const max = Number(line.dataset.maxWidth);
        if (line.getComputedTextLength() > max) {
            line.setAttribute("textLength", String(max));
            line.setAttribute("lengthAdjust", "spacingAndGlyphs");
        }
    });
}

export function parseProject(value: unknown): Certificate {
    const object = (input: unknown): Record<string, unknown> => {
        if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid certificate project.");
        return input as Record<string, unknown>;
    };
    const string = (input: unknown, max: number) => {
        if (typeof input !== "string" || input.length > max) throw new Error("Invalid certificate text.");
        return input;
    };
    const number = (input: unknown, min: number, max: number) => {
        if (typeof input !== "number" || !Number.isFinite(input) || input < min || input > max) throw new Error("Invalid layer dimensions.");
        return input;
    };
    const choice = <T extends string>(input: unknown, choices: readonly T[]): T => {
        if (!choices.includes(input as T)) throw new Error("Unsupported project option.");
        return input as T;
    };
    const color = (input: unknown, transparent = false) => {
        if (transparent && input === "none") return "none";
        const hex = string(input, 7);
        if (!/^#[a-f0-9]{6}$/i.test(hex)) throw new Error("Invalid color.");
        return hex;
    };
    const project = object(value);
    if (project.version !== 1 || !Array.isArray(project.layers) || project.layers.length > MAX_LAYERS) throw new Error("Unsupported certificate project.");
    const ids = new Set<string>();
    const layers = project.layers.map((entry): Layer => {
        const layer = object(entry);
        const id = string(layer.id, 80);
        if (!id || ids.has(id)) throw new Error("Duplicate layer ID.");
        ids.add(id);
        const base = { id, name: string(layer.name, 120), x: number(layer.x, 0, 100), y: number(layer.y, 0, 100),
            rotation: number(layer.rotation, -180, 180), opacity: number(layer.opacity, 0, 100), locked: layer.locked === true };
        const width = number(layer.width, 1, 100);
        if (layer.type === "qr") {
            const payload = string(layer.payload, 2953);
            qrMatrix(payload, DEFAULT_QR_STYLE);
            return { ...base, type: "qr", width, payload, opacity: 100 };
        }
        if (layer.type === "text") {
            if (layer.weight !== 400 && layer.weight !== 700) throw new Error("Invalid text weight.");
            return { ...base, type: "text", width, text: string(layer.text, 1200), font: choice(layer.font, Object.keys(FONTS) as Font[]),
                size: number(layer.size, 8, 200), color: color(layer.color), weight: layer.weight, italic: layer.italic === true,
                align: choice(layer.align, ["left", "center", "right"]), direction: choice(layer.direction, ["auto", "ltr", "rtl"]) };
        }
        const height = number(layer.height, 1, 100);
        if (layer.type === "shape") {
            return { ...base, type: "shape", width, height, shape: choice(layer.shape, SHAPES),
                fill: color(layer.fill, true), stroke: color(layer.stroke, true), strokeWidth: number(layer.strokeWidth, 0, 24) };
        }
        if (layer.type !== "image") throw new Error("Unsupported layer type.");
        const src = string(layer.src, 6_000_000);
        if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(src)) throw new Error("Invalid embedded image.");
        return { ...base, type: "image", src, width, height, fit: choice(layer.fit, ["contain", "cover"]) };
    });
    return {
        version: 1, title: string(project.title, 100), orientation: choice(project.orientation, ["portrait", "landscape"]),
        paper: choice(project.paper, ["A4", "Letter"]), motif: choice(project.motif, MOTIFS), background: color(project.background),
        ink: color(project.ink), accent: color(project.accent), layers,
    };
}
