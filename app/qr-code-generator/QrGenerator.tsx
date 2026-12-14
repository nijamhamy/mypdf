"use client";

import { useMemo, useRef, useState } from "react";
import {
    CheckCircle2,
    Copy,
    Download,
    ExternalLink,
    FileText,
    Layers,
    Palette,
    QrCode,
    ScanLine,
    Search,
    Upload,
} from "lucide-react";
import QrArtwork from "@/components/QrArtwork";
import { downloadFile, fileStem, readCertificateImage } from "@/lib/certificate-browser";
import { checkQr, qrCanvas, qrSvg } from "@/lib/qr-browser";
import {
    contrastRatio,
    DEFAULT_QR_STYLE,
    defaultQrIcon,
    ICONS,
    LEVELS,
    qrMatrix,
    qrPayload,
    QR_TYPES,
    SHAPES,
    SOCIAL,
    type QrIcon,
    type QrStyle,
    type QrType,
    type Social,
} from "@/lib/qr-code";

const field = "mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900";
const button =
    "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const action =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";

type Field = { key: string; label: string; type?: string; placeholder?: string };
type StudioTab = "single" | "batch" | "decode";

const COLOR_PRESETS = [
    { name: "Classic", ink: "#111827", paper: "#ffffff" },
    { name: "Navy Pro", ink: "#1e3a8a", paper: "#f8fafc" },
    { name: "Emerald", ink: "#065f46", paper: "#ffffff" },
    { name: "Crimson", ink: "#991b1b", paper: "#fffbfb" },
    { name: "Violet", ink: "#4c1d95", paper: "#ffffff" },
    { name: "Warm Ink", ink: "#292524", paper: "#fffbeb" },
] as const;

const phone: Field = { key: "phone", label: "Phone number", type: "tel", placeholder: "+94 77 123 4567" };
const message: Field = { key: "message", label: "Message (optional)", type: "textarea" };
const fields: Record<QrType, Field[]> = {
    url: [{ key: "url", label: "Website address", placeholder: "https://example.com" }],
    text: [{ key: "text", label: "Text to encode", type: "textarea" }],
    social: [{ key: "social", label: "Profile link or handle", placeholder: "@yourname" }],
    whatsapp: [phone, message],
    contact: [
        { key: "name", label: "Full name" },
        { key: "organization", label: "Organization (optional)" },
        { key: "job", label: "Job title (optional)" },
        { ...phone, label: "Phone number (optional)" },
        { key: "email", label: "Email (optional)", type: "email" },
        { key: "url", label: "Website (optional)" },
    ],
    location: [
        { key: "latitude", label: "Latitude", placeholder: "6.9271" },
        { key: "longitude", label: "Longitude", placeholder: "79.8612" },
    ],
    wifi: [
        { key: "ssid", label: "Network name" },
        { key: "password", label: "Network password", type: "password" },
    ],
    email: [
        { key: "email", label: "Email address", type: "email" },
        { key: "subject", label: "Subject (optional)" },
        message,
    ],
    phone: [phone],
    sms: [phone, message],
    event: [
        { key: "title", label: "Event name" },
        { key: "start", label: "Starts (local time)", type: "datetime-local" },
        { key: "end", label: "Ends (local time)", type: "datetime-local" },
        { key: "place", label: "Location (optional)" },
    ],
};

function detectPayloadKind(raw: string): string {
    if (/^https?:\/\//i.test(raw)) return "Website URL";
    if (/^WIFI:/i.test(raw)) return "Wi-Fi Network";
    if (/^BEGIN:VCARD/i.test(raw)) return "Contact Card (vCard)";
    if (/^BEGIN:VEVENT/i.test(raw)) return "Calendar Event";
    if (/^mailto:/i.test(raw)) return "Email";
    if (/^tel:/i.test(raw)) return "Phone Number";
    if (/^smsto?:/i.test(raw)) return "SMS Message";
    if (/^geo:/i.test(raw)) return "GPS Location";
    return "Plain Text";
}

function addCaptionToCanvas(sourceCanvas: HTMLCanvasElement, caption: string, ink: string, paper: string): HTMLCanvasElement {
    const text = caption.trim();
    if (!text) return sourceCanvas;
    const pad = Math.round(sourceCanvas.width * 0.14);
    const out = document.createElement("canvas");
    out.width = sourceCanvas.width;
    out.height = sourceCanvas.height + pad;
    const ctx = out.getContext("2d");
    if (!ctx) return sourceCanvas;
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.round(sourceCanvas.width * 0.065)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text.slice(0, 36), out.width / 2, sourceCanvas.height + pad / 2 - 4);
    return out;
}

export default function QrGenerator() {
    const [tab, setTab] = useState<StudioTab>("single");
    const [type, setType] = useState<QrType>("url");
    const [platform, setPlatform] = useState<Social>("Instagram");
    const [data, setData] = useState<Partial<Record<QrType, Record<string, string>>>>({
        url: { url: "https://mypdf.site/" },
    });
    const [style, setStyle] = useState<QrStyle>(DEFAULT_QR_STYLE);
    const [caption, setCaption] = useState("");
    const [name, setName] = useState("mypdf-qr-code");
    const [size, setSize] = useState(1024);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const preview = useRef<HTMLDivElement>(null);

    // Batch generator state
    const [batchInput, setBatchInput] = useState(
        "https://mypdf.site/\nhttps://mypdf.site/merge-pdf\nhttps://mypdf.site/compress-pdf"
    );
    const [batchProgress, setBatchProgress] = useState("");

    // Decoder state
    const [decoded, setDecoded] = useState<{ text: string; kind: string; fileName: string } | null>(null);
    const [decodeError, setDecodeError] = useState("");

    const values = data[type] ?? {};
    const generated = useMemo(() => {
        try {
            const payload = qrPayload(type, data[type] ?? {}, platform);
            return { payload, matrix: qrMatrix(payload, style) };
        } catch (error) {
            return { error: (error as Error).message };
        }
    }, [type, data, platform, style]);

    const ratio = contrastRatio(style.ink, style.paper);
    const readable = ratio >= 4.5;
    const ready = !!generated.matrix && readable && (style.icon !== "Custom" || !!style.logo);

    function edit(key: string, value: string) {
        setData((before) => ({ ...before, [type]: { ...before[type], [key]: value } }));
        setNotice("");
    }

    function look(patch: Partial<QrStyle>) {
        setStyle((before) => ({ ...before, ...patch }));
        setNotice("");
    }

    async function upload(file: File) {
        setBusy(true);
        try {
            const { src } = await readCertificateImage(file);
            look({ icon: "Custom", logo: src });
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "Could not open that logo.");
        } finally {
            setBusy(false);
        }
    }

    async function output(kind: "scan" | "svg" | "png" | "pdf" | "copy") {
        const svg = preview.current?.querySelector("svg");
        if (!svg || !generated.payload || !ready || busy) return;
        setBusy(true);
        setNotice("");
        try {
            const markup = qrSvg(svg, size);
            const passes = await checkQr(markup, generated.payload, size);
            if (!passes) {
                setNotice("Scan check failed. Try Square modules, remove the center icon, or shorten the content.");
                return;
            }
            if (kind === "scan") {
                setNotice("Scan check passed! The QR code decoded cleanly to the original content.");
                return;
            }
            if (kind === "svg") {
                downloadFile(new Blob([markup], { type: "image/svg+xml" }), `${fileStem(name)}.svg`);
                setNotice("Vector SVG downloaded. Scan check passed.");
                return;
            }
            const { canvas } = await qrCanvas(markup, size);
            const finalCanvas = addCaptionToCanvas(canvas, caption, style.ink, style.paper);
            const pngBlob = await new Promise<Blob>((resolve, reject) =>
                finalCanvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG export failed."))), "image/png")
            );

            if (kind === "pdf") {
                const { PDFDocument } = await import("pdf-lib");
                const pdfDoc = await PDFDocument.create();
                const page = pdfDoc.addPage([595.28, 841.89]); // A4
                const pngImg = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
                const maxW = 360;
                const scale = maxW / pngImg.width;
                const drawW = pngImg.width * scale;
                const drawH = pngImg.height * scale;
                page.drawImage(pngImg, {
                    x: (595.28 - drawW) / 2,
                    y: (841.89 - drawH) / 2,
                    width: drawW,
                    height: drawH,
                });
                const bytes = await pdfDoc.save();
                downloadFile(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), `${fileStem(name)}.pdf`);
                setNotice("Print-ready A4 PDF downloaded. Scan check passed.");
                return;
            }

            if (kind === "copy") {
                await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
                setNotice("QR image copied to clipboard.");
            } else {
                downloadFile(pngBlob, `${fileStem(name)}.png`);
                setNotice("PNG downloaded. Scan check passed.");
            }
        } catch (error) {
            setNotice(
                kind === "copy"
                    ? "Clipboard access was unavailable. Download the PNG instead."
                    : error instanceof Error
                    ? error.message
                    : "The QR code could not be exported."
            );
        } finally {
            setBusy(false);
        }
    }

    async function runBatchZip() {
        const lines = batchInput
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 50);
        if (!lines.length || busy) return;
        setBusy(true);
        setBatchProgress("Generating QR codes…");
        setNotice("");
        try {
            const QRCode = (await import("qrcode")).default;
            const { default: JSZip } = await import("jszip");
            const zip = new JSZip();
            for (let i = 0; i < lines.length; i++) {
                const item = lines[i];
                setBatchProgress(`Generating ${i + 1} of ${lines.length}…`);
                const dataUrl = await QRCode.toDataURL(item, {
                    width: Math.min(size, 1024),
                    margin: style.margin,
                    errorCorrectionLevel: style.level,
                    color: { dark: style.ink, light: style.paper },
                });
                const base64 = dataUrl.split(",")[1] ?? "";
                const safeLabel = item.replace(/^https?:\/\//i, "").replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 40) || `qr-${i + 1}`;
                zip.file(`${String(i + 1).padStart(2, "0")}-${safeLabel}.png`, base64, { base64: true });
            }
            const blob = await zip.generateAsync({ type: "blob" });
            downloadFile(blob, "qr-codes-batch.zip");
            setNotice(`Generated and downloaded ${lines.length} QR codes in qr-codes-batch.zip.`);
        } catch (err) {
            setNotice(err instanceof Error ? err.message : "Batch QR generation failed.");
        } finally {
            setBatchProgress("");
            setBusy(false);
        }
    }

    async function decodeQrImage(file: File) {
        setBusy(true);
        setDecoded(null);
        setDecodeError("");
        try {
            const bitmap = await createImageBitmap(file);
            const canvas = document.createElement("canvas");
            const maxDim = 1600;
            const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("Canvas context unavailable.");
            ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            bitmap.close();
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const { default: jsQR } = await import("jsqr");
            const result = jsQR(imageData.data, imageData.width, imageData.height);
            if (!result) {
                setDecodeError("No QR code found in this image. Try a sharper, unobstructed image with good contrast.");
                return;
            }
            setDecoded({ text: result.data, kind: detectPayloadKind(result.data), fileName: file.name });
        } catch (err) {
            setDecodeError(err instanceof Error ? err.message : "Could not read that image.");
        } finally {
            setBusy(false);
        }
    }

    const batchCount = batchInput
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean).length;

    return (
        <div className="space-y-5">
            {/* Studio Mode Tabs */}
            <div className="flex flex-wrap gap-2 rounded-2xl border border-gray-200 bg-gray-50 p-2" role="tablist" aria-label="QR Studio Modes">
                {(
                    [
                        { id: "single", label: "Single QR Designer", icon: QrCode },
                        { id: "batch", label: "Batch QR Generator (ZIP)", icon: Layers },
                        { id: "decode", label: "Scan / Decode QR Image", icon: Search },
                    ] as const
                ).map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={tab === id}
                        onClick={() => {
                            setTab(id);
                            setNotice("");
                        }}
                        className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                            tab === id
                                ? "bg-red-700 text-white shadow-xs"
                                : "border border-gray-200 bg-white text-gray-800 hover:border-red-400"
                        }`}
                    >
                        <Icon size={16} aria-hidden="true" /> {label}
                    </button>
                ))}
            </div>

            {/* ==================== TAB 1: SINGLE QR DESIGNER ==================== */}
            {tab === "single" && (
                <fieldset
                    disabled={busy}
                    className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.82fr)]"
                >
                    <div className="min-w-0 space-y-4">
                        <section className="space-y-3 rounded-xl border border-gray-200 p-4" aria-labelledby="qr-content">
                            <h2 id="qr-content" className="font-bold text-gray-900">
                                1. QR content
                            </h2>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {(Object.entries(QR_TYPES) as [QrType, string][]).map(([id, label]) => (
                                    <button
                                        key={id}
                                        type="button"
                                        className={type === id ? action : button}
                                        aria-pressed={type === id}
                                        onClick={() => {
                                            setType(id);
                                            look({ icon: defaultQrIcon(id, platform) });
                                        }}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            {type === "social" && (
                                <label className="block text-sm font-semibold">
                                    Social platform
                                    <select
                                        className={field}
                                        value={platform}
                                        onChange={(event) => {
                                            const value = event.currentTarget.value as Social;
                                            setPlatform(value);
                                            look({ icon: value });
                                        }}
                                    >
                                        {Object.keys(SOCIAL).map((value) => (
                                            <option key={value}>{value}</option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            {type === "wifi" && (
                                <label className="block text-sm font-semibold">
                                    Security
                                    <select
                                        className={field}
                                        value={values.security || "WPA"}
                                        onChange={(event) => edit("security", event.currentTarget.value)}
                                    >
                                        <option value="WPA">WPA / WPA2</option>
                                        <option>WEP</option>
                                        <option value="nopass">Open network</option>
                                    </select>
                                </label>
                            )}
                            <div className="grid gap-3 sm:grid-cols-2">
                                {fields[type]
                                    .filter((item) => item.key !== "password" || values.security !== "nopass")
                                    .map(({ key, label, type: inputType, placeholder }) => (
                                        <label
                                            key={key}
                                            className={`block text-sm font-semibold ${
                                                inputType === "textarea" || fields[type].length === 1 ? "sm:col-span-2" : ""
                                            }`}
                                        >
                                            {label}
                                            {inputType === "textarea" ? (
                                                <textarea
                                                    rows={3}
                                                    className={field}
                                                    maxLength={2953}
                                                    placeholder={placeholder}
                                                    value={values[key] ?? ""}
                                                    onChange={(event) => edit(key, event.currentTarget.value)}
                                                />
                                            ) : (
                                                <input
                                                    className={field}
                                                    type={inputType || "text"}
                                                    placeholder={placeholder}
                                                    maxLength={2200}
                                                    autoComplete="off"
                                                    value={values[key] ?? ""}
                                                    onChange={(event) => edit(key, event.currentTarget.value)}
                                                />
                                            )}
                                        </label>
                                    ))}
                            </div>
                            {type === "wifi" && (
                                <label className="flex items-center gap-2 text-sm font-semibold">
                                    <input
                                        type="checkbox"
                                        className="accent-red-700"
                                        checked={values.hidden === "true"}
                                        onChange={(event) => edit("hidden", String(event.currentTarget.checked))}
                                    />{" "}
                                    Hidden network
                                </label>
                            )}
                        </section>

                        <section className="space-y-3 rounded-xl border border-gray-200 p-4" aria-labelledby="qr-design">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h2 id="qr-design" className="font-bold text-gray-900">
                                    2. Design, colors &amp; caption
                                </h2>
                                <button
                                    type="button"
                                    className={button}
                                    onClick={() => {
                                        look({ ...DEFAULT_QR_STYLE, logo: undefined });
                                        setCaption("");
                                    }}
                                >
                                    Reset design
                                </button>
                            </div>

                            {/* Color Presets */}
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 mr-1">
                                    <Palette size={13} aria-hidden="true" /> Themes:
                                </span>
                                {COLOR_PRESETS.map((preset) => (
                                    <button
                                        key={preset.name}
                                        type="button"
                                        onClick={() => look({ ink: preset.ink, paper: preset.paper })}
                                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-800 hover:border-red-400"
                                    >
                                        <span
                                            className="inline-block size-3 rounded-full border border-gray-300"
                                            style={{ backgroundColor: preset.ink }}
                                        />
                                        {preset.name}
                                    </button>
                                ))}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <label className="text-sm font-semibold">
                                    Module color
                                    <input
                                        type="color"
                                        value={style.ink}
                                        className={`${field} h-10 cursor-pointer`}
                                        onChange={(event) => look({ ink: event.currentTarget.value })}
                                    />
                                </label>
                                <label className="text-sm font-semibold">
                                    Background
                                    <input
                                        type="color"
                                        value={style.paper}
                                        className={`${field} h-10 cursor-pointer`}
                                        onChange={(event) => look({ paper: event.currentTarget.value })}
                                    />
                                </label>
                                <label className="text-sm font-semibold">
                                    Module shape
                                    <select
                                        className={field}
                                        value={style.shape}
                                        onChange={(event) => look({ shape: event.currentTarget.value as QrStyle["shape"] })}
                                    >
                                        {SHAPES.map((shape) => (
                                            <option key={shape}>{shape}</option>
                                        ))}
                                    </select>
                                </label>
                                <label className="text-sm font-semibold">
                                    Error correction
                                    <select
                                        className={field}
                                        disabled={style.icon !== "None"}
                                        value={style.icon === "None" ? style.level : "H"}
                                        onChange={(event) => look({ level: event.currentTarget.value as QrStyle["level"] })}
                                    >
                                        {LEVELS.map((level, index) => (
                                            <option key={level} value={level}>
                                                {["Low (L)", "Medium (M)", "Quartile (Q)", "High (H)"][index]}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="text-sm font-semibold">
                                    Center icon
                                    <select
                                        className={field}
                                        value={style.icon}
                                        onChange={(event) => look({ icon: event.currentTarget.value as QrIcon })}
                                    >
                                        {ICONS.map((icon) => (
                                            <option key={icon}>{icon}</option>
                                        ))}
                                    </select>
                                </label>
                                <label className="text-sm font-semibold">
                                    Quiet zone · {style.margin} modules
                                    <input
                                        type="range"
                                        className="mt-3 block w-full accent-red-700"
                                        min={4}
                                        max={10}
                                        value={style.margin}
                                        onChange={(event) => look({ margin: Number(event.currentTarget.value) })}
                                    />
                                </label>
                                <label className="col-span-2 text-sm font-semibold">
                                    Bottom caption (optional — included in PNG &amp; Print PDF)
                                    <input
                                        className={field}
                                        maxLength={36}
                                        placeholder="e.g. SCAN ME · JOIN WI-FI · VISIT WEBSITE"
                                        value={caption}
                                        onChange={(e) => setCaption(e.target.value)}
                                    />
                                </label>
                            </div>

                            <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${button}`}>
                                <Upload size={15} aria-hidden="true" /> Upload custom center logo
                                <input
                                    className="sr-only"
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
                                    onChange={(event) => {
                                        const file = event.currentTarget.files?.[0];
                                        event.currentTarget.value = "";
                                        if (file) void upload(file);
                                    }}
                                />
                            </label>
                            {style.icon === "Custom" && !style.logo && (
                                <p className="text-sm text-red-800">Choose a PNG, JPG or WebP logo.</p>
                            )}
                        </section>
                    </div>

                    <section
                        className="min-w-0 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4 lg:sticky lg:top-24"
                        aria-labelledby="qr-preview"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <h2 id="qr-preview" className="font-bold text-gray-900">
                                Live Preview
                            </h2>
                            <span
                                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                    readable
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                        : "border-red-200 bg-red-50 text-red-800"
                                }`}
                            >
                                Contrast {ratio.toFixed(1)}:1 {readable ? "✓" : "Low"}
                            </span>
                        </div>

                        <div
                            className="mx-auto w-full max-w-xs overflow-hidden rounded-xl border border-gray-200 shadow-xs"
                            style={{ backgroundColor: style.paper }}
                        >
                            <div ref={preview} className="grid aspect-square w-full place-items-center">
                                {generated.matrix ? (
                                    <QrArtwork matrix={generated.matrix} style={style} className="block h-auto w-full" />
                                ) : (
                                    <p className="px-5 text-center text-sm text-gray-600">{generated.error}</p>
                                )}
                            </div>
                            {caption.trim() && (
                                <p
                                    className="pb-3 text-center text-sm font-bold tracking-wide"
                                    style={{ color: style.ink }}
                                >
                                    {caption.trim()}
                                </p>
                            )}
                        </div>

                        {!readable && (
                            <p className="text-xs font-semibold text-red-800">
                                Choose darker modules and a lighter background (4.5:1+ contrast) so phone cameras scan reliably.
                            </p>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                            <label className="text-sm font-semibold">
                                File name
                                <input
                                    className={field}
                                    maxLength={85}
                                    value={name}
                                    onChange={(event) => setName(event.currentTarget.value)}
                                />
                            </label>
                            <label className="text-sm font-semibold">
                                Resolution
                                <select
                                    className={field}
                                    value={size}
                                    onChange={(event) => {
                                        setSize(Number(event.currentTarget.value));
                                        setNotice("");
                                    }}
                                >
                                    {[512, 1024, 2048].map((pixels) => (
                                        <option key={pixels} value={pixels}>
                                            {pixels} × {pixels} px
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button className={action} type="button" disabled={!ready} onClick={() => void output("png")}>
                                <Download size={15} aria-hidden="true" /> PNG
                            </button>
                            <button className={button} type="button" disabled={!ready} onClick={() => void output("svg")}>
                                SVG
                            </button>
                            <button className={button} type="button" disabled={!ready} onClick={() => void output("pdf")}>
                                <FileText size={15} aria-hidden="true" /> Print PDF
                            </button>
                            <button className={button} type="button" disabled={!ready} onClick={() => void output("copy")}>
                                <Copy size={15} aria-hidden="true" /> Copy
                            </button>
                            <button className={button} type="button" disabled={!ready} onClick={() => void output("scan")}>
                                <ScanLine size={15} aria-hidden="true" /> Scan check
                            </button>
                        </div>
                        <p className="min-h-5 text-sm font-medium text-gray-700" role="status">
                            {busy ? "Working…" : notice}
                        </p>
                    </section>
                </fieldset>
            )}

            {/* ==================== TAB 2: BATCH QR GENERATOR ==================== */}
            {tab === "batch" && (
                <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">Batch QR Code Generator (Up to 50 items → ZIP)</h2>
                        <p className="mt-1 text-sm text-gray-600">
                            Enter one URL, SKU, ticket code, or text entry per line. All QR codes use your current color and
                            resolution settings and download together as a ZIP archive.
                        </p>
                    </div>
                    <label className="block text-sm font-semibold text-gray-800">
                        Items to encode ({Math.min(batchCount, 50)} of 50 max)
                        <textarea
                            rows={8}
                            className={`${field} font-mono text-xs`}
                            value={batchInput}
                            onChange={(e) => setBatchInput(e.target.value)}
                            placeholder={"https://example.com/item-1\nhttps://example.com/item-2\nSKU-003"}
                        />
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            className={action}
                            disabled={busy || batchCount === 0}
                            onClick={() => void runBatchZip()}
                        >
                            <Download size={16} aria-hidden="true" /> Generate &amp; Download ZIP ({Math.min(batchCount, 50)})
                        </button>
                        {(batchProgress || notice) && (
                            <p role="status" className="text-sm font-medium text-gray-700">
                                {batchProgress || notice}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* ==================== TAB 3: QR IMAGE DECODER ==================== */}
            {tab === "decode" && (
                <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">Decode &amp; Inspect a QR Code Image</h2>
                        <p className="mt-1 text-sm text-gray-600">
                            Upload any PNG, JPG, or WebP screenshot containing a QR code to verify what URL or text it contains
                            before printing or sharing. Decoded 100% locally in your browser.
                        </p>
                    </div>

                    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center transition hover:border-red-500 hover:bg-red-50/40">
                        <Upload size={28} className="text-red-700" aria-hidden="true" />
                        <span className="text-sm font-bold text-gray-900">Click to select a QR code image</span>
                        <span className="text-xs text-gray-600">PNG, JPG, WebP supported</span>
                        <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) void decodeQrImage(file);
                            }}
                        />
                    </label>

                    {decodeError && (
                        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-900">
                            {decodeError}
                        </p>
                    )}

                    {decoded && (
                        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-900">
                                    <CheckCircle2 size={17} aria-hidden="true" /> QR Decoded ({decoded.kind})
                                </span>
                                <span className="text-xs text-emerald-800">{decoded.fileName}</span>
                            </div>
                            <pre className="overflow-x-auto rounded-lg border border-emerald-200 bg-white p-3 font-mono text-xs text-gray-900 whitespace-pre-wrap break-all">
                                {decoded.text}
                            </pre>
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    className={button}
                                    onClick={() => {
                                        void navigator.clipboard.writeText(decoded.text);
                                        setNotice("Decoded text copied.");
                                    }}
                                >
                                    <Copy size={15} aria-hidden="true" /> Copy content
                                </button>
                                {/^https?:\/\//i.test(decoded.text) && (
                                    <a
                                        href={decoded.text}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={action}
                                    >
                                        <ExternalLink size={15} aria-hidden="true" /> Open URL
                                    </a>
                                )}
                            </div>
                            {notice && <p className="text-xs font-semibold text-emerald-900">{notice}</p>}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
