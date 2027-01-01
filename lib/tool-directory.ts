import { ArrowRightLeft, Braces, Files, LayoutTemplate, PenLine, ScanText } from "lucide-react";
import { TOOLS } from "./tools";

export const TOOL_GROUPS = [
    { id: "organize", label: "Organize PDFs", icon: Files, color: "bg-rose-100 text-rose-800", border: "border-rose-200",
        ids: ["merge-pdf", "split-pdf", "compress-pdf", "rotate-pdf", "page-numbers", "pdf-bookmarks", "crop-pdf", "booklet-nup-pdf"] },
    { id: "convert", label: "Convert files", icon: ArrowRightLeft, color: "bg-blue-100 text-blue-800", border: "border-blue-200",
        ids: ["pdf-to-excel", "audio-converter", "black-white-pdf", "dark-mode-pdf", "pdf-to-word", "jpg-to-pdf", "pdf-to-jpg"] },
    { id: "edit", label: "Edit & sign", icon: PenLine, color: "bg-violet-100 text-violet-800", border: "border-violet-200",
        ids: ["edit-pdf", "sign-pdf", "redact-pdf", "sanitize-pdf", "compare-pdf", "watermark-pdf", "flatten-pdf"] },
    { id: "scan", label: "Scan & OCR", icon: ScanText, color: "bg-teal-100 text-teal-800", border: "border-teal-200",
        ids: ["paperluma-scan", "deskew-pdf", "ocr-pdf-image"] },
    { id: "create", label: "Create documents", icon: LayoutTemplate, color: "bg-amber-100 text-amber-900", border: "border-amber-200",
        ids: ["pdf-study-cards", "invoice-maker", "resume-cv-builder", "certificate-maker", "qr-code-generator", "image-sheet"] },
    { id: "developer", label: "Developer & AI tools", icon: Braces, color: "bg-emerald-100 text-emerald-800", border: "border-emerald-200",
        ids: ["ai-prompt-studio", "json-formatter", "markdown-to-pdf"] },
] as const;

export type DirectoryGroup = typeof TOOL_GROUPS[number]["id"];
const byId = new Map(TOOLS.map((tool) => [tool.id, tool]));
export const toolById = (id: string) => byId.get(id);
const assigned = new Set<string>(TOOL_GROUPS.flatMap(({ ids }) => [...ids]));
const unassigned = TOOLS.filter(({ id }) => !assigned.has(id));

const aliases: Record<string, string> = {
    "deskew-pdf": "deskew straighten crooked tilted scan align level rotate fine angle scanner border clean",
    "pdf-study-cards": "flashcards anki quizlet study notes exam revision student textbook printable cards cloze active recall",
    "pdf-bookmarks": "bookmark bookmarks outline table of contents toc chapters ebook thesis binder acrobat clickable index",
    "sanitize-pdf": "sanitize scrub metadata author xmp privacy audit security remove javascript comments legal clean hidden data",
    "pdf-to-excel": "pdf to excel xlsx csv bank statement table extractor finance accounting invoice spreadsheet google sheets",
    "ai-prompt-studio": "ai helper prompt builder gemini chatgpt claude midjourney old photo to hd restore upscale blurry photo enhance image generator",
    "audio-converter": "audio mp3 wav aiff flac ogg m4a aac webm opus mp4 to mp3 video to audio music converter trimmer normalize fade speed id3 batch",
    "dark-mode-pdf": "dark mode invert night reading oled black sepia eye friendly study",
    "redact-pdf": "redact blackout censor hide sensitive bank account mask permanent",
    "compare-pdf": "compare diff difference contract side by side visual text changes",
    "crop-pdf": "crop trim whitespace margins borders kindle tablet",
    "booklet-nup-pdf": "booklet n-up 2-up 4-up 6-up 9-up saddle stitch fold print multiple pages per sheet",
    "markdown-to-pdf": "markdown md readme chatgpt gemini notes html to pdf",
    "json-formatter": "json jason formatter beautify minify validate lint repair diff compare tree yaml csv xml typescript schema jsonpath developer api",
    "black-white-pdf": "bw black white grayscale greyscale monochrome color book print ink கருப்பு வெள்ளை",
    "merge-pdf": "combine join together ஒன்றிணை",
    "split-pdf": "extract separate remove pages பிரி",
    "compress-pdf": "reduce size smaller shrink MB சுருக்கு",
    "pdf-to-word": "docx convert editable microsoft word",
    "pdf-to-jpg": "pdf to image png webp pictures",
    "jpg-to-pdf": "image to pdf photo png webp",
    "ocr-pdf-image": "image to text searchable scan recognize படம் எழுத்து",
    "paperluma-scan": "photo scanner paper crop",
    "sign-pdf": "draw sign signature e signature கையொப்பம்",
    "flatten-pdf": "fillable forms flatten fields make fixed",
    "resume-cv-builder": "job application cv résumé resume ats",
    "invoice-maker": "bill billing receipt tax gst vat",
};

function normalize(value: string) {
    return value.toLowerCase().normalize("NFKD").replace(/\p{Diacritic}/gu, "").replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();
}

export function toolGroups(query = "", category: DirectoryGroup | "all" = "all") {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return TOOL_GROUPS.filter((group) => category === "all" || group.id === category).map((group) => {
        const configured = group.ids.flatMap((id) => {
            const tool = toolById(id);
            return tool ? [tool] : [];
        });
        const extra = unassigned.filter(({ category }) => (category === "optimize" ? "organize" : category) === group.id);
        const tools = [...configured, ...extra].filter((tool) => {
            const haystack = normalize([tool.title, tool.short, group.label, ...tool.keywords, ...tool.points, aliases[tool.id] ?? ""].join(" "));
            return words.every((word) => haystack.includes(word));
        });
        return { ...group, tools };
    });
}
