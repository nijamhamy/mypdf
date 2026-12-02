"use client";

import { useMemo, useRef, useState } from "react";
import { Download, ScanLine } from "lucide-react";
import QrArtwork from "@/components/QrArtwork";
import { downloadFile, fileStem, readCertificateImage } from "@/lib/certificate-browser";
import { checkQr, qrCanvas, qrSvg } from "@/lib/qr-browser";
import {
    contrastRatio, DEFAULT_QR_STYLE, defaultQrIcon, ICONS, LEVELS, qrMatrix, qrPayload,
    QR_TYPES, SHAPES, SOCIAL, type QrIcon, type QrStyle, type QrType, type Social,
} from "@/lib/qr-code";

const field = "mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900";
const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const action = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
type Field = { key: string; label: string; type?: string; placeholder?: string };
const phone: Field = { key: "phone", label: "Phone number", type: "tel", placeholder: "+94 77 123 4567" };
const message: Field = { key: "message", label: "Message (optional)", type: "textarea" };
const fields: Record<QrType, Field[]> = {
    url: [{ key: "url", label: "Website address", placeholder: "https://example.com" }],
    text: [{ key: "text", label: "Text to encode", type: "textarea" }],
    social: [{ key: "social", label: "Profile link or handle", placeholder: "@yourname" }],
    whatsapp: [phone, message],
    contact: [{ key: "name", label: "Full name" }, { key: "organization", label: "Organization (optional)" },
        { key: "job", label: "Job title (optional)" }, { ...phone, label: "Phone number (optional)" },
        { key: "email", label: "Email (optional)", type: "email" }, { key: "url", label: "Website (optional)" }],
    location: [{ key: "latitude", label: "Latitude", placeholder: "6.9271" }, { key: "longitude", label: "Longitude", placeholder: "79.8612" }],
    wifi: [{ key: "ssid", label: "Network name" }, { key: "password", label: "Network password", type: "password" }],
    email: [{ key: "email", label: "Email address", type: "email" }, { key: "subject", label: "Subject (optional)" }, message],
    phone: [phone],
    sms: [phone, message],
    event: [{ key: "title", label: "Event name" }, { key: "start", label: "Starts (local time)", type: "datetime-local" },
        { key: "end", label: "Ends (local time)", type: "datetime-local" }, { key: "place", label: "Location (optional)" }],
};

export default function QrGenerator() {
    const [type, setType] = useState<QrType>("url");
    const [platform, setPlatform] = useState<Social>("Instagram");
    const [data, setData] = useState<Partial<Record<QrType, Record<string, string>>>>({ url: { url: "https://mypdf.site/" } });
    const [style, setStyle] = useState<QrStyle>(DEFAULT_QR_STYLE);
    const [name, setName] = useState("mypdf-qr-code");
    const [size, setSize] = useState(1024);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const preview = useRef<HTMLDivElement>(null);
    const values = data[type] ?? {};
    const generated = useMemo(() => {
        try {
            const payload = qrPayload(type, data[type] ?? {}, platform);
            return { payload, matrix: qrMatrix(payload, style) };
        } catch (error) { return { error: (error as Error).message }; }
    }, [type, data, platform, style]);
    const readable = contrastRatio(style.ink, style.paper) >= 4.5;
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
        } catch (error) { setNotice(error instanceof Error ? error.message : "Could not open that logo."); }
        finally { setBusy(false); }
    }

    async function output(kind: "scan" | "svg" | "png" | "copy") {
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
                setNotice("Scan check passed. The preview decoded to the original content.");
                return;
            }
            if (kind === "svg") {
                downloadFile(new Blob([markup], { type: "image/svg+xml" }), `${fileStem(name)}.svg`);
                setNotice("SVG downloaded. Scan check passed.");
                return;
            }
            const { canvas } = await qrCanvas(markup, size);
            const image = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG export failed.")), "image/png"));
            if (kind === "copy") {
                await navigator.clipboard.write([new ClipboardItem({ "image/png": image })]);
                setNotice("QR image copied to your clipboard.");
            } else {
                downloadFile(image, `${fileStem(name)}.png`);
                setNotice("PNG downloaded. Scan check passed.");
            }
        } catch (error) { setNotice(kind === "copy" ? "Clipboard access was unavailable. Download the PNG instead." : error instanceof Error ? error.message : "The QR code could not be exported."); }
        finally { setBusy(false); }
    }

    return (
        <fieldset disabled={busy} className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(290px,0.8fr)]">
            <div className="min-w-0 space-y-4">
                <section className="space-y-3 rounded-xl border border-gray-200 p-4" aria-labelledby="qr-content">
                    <h2 id="qr-content" className="font-bold text-gray-900">QR content</h2>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {(Object.entries(QR_TYPES) as [QrType, string][]).map(([id, label]) =>
                            <button key={id} type="button" className={type === id ? action : button} aria-pressed={type === id} onClick={() => {
                                setType(id);
                                look({ icon: defaultQrIcon(id, platform) });
                            }}>{label}</button>)}
                    </div>
                    {type === "social" && <label className="block text-sm font-semibold">Social platform
                        <select className={field} value={platform} onChange={(event) => {
                            const value = event.currentTarget.value as Social;
                            setPlatform(value);
                            look({ icon: value });
                        }}>
                            {Object.keys(SOCIAL).map((value) => <option key={value}>{value}</option>)}
                        </select>
                    </label>}
                    {type === "wifi" && <label className="block text-sm font-semibold">Security
                        <select className={field} value={values.security || "WPA"} onChange={(event) => edit("security", event.currentTarget.value)}>
                            <option value="WPA">WPA / WPA2</option><option>WEP</option><option value="nopass">Open network</option>
                        </select>
                    </label>}
                    <div className="grid gap-3 sm:grid-cols-2">
                        {fields[type].filter((item) => item.key !== "password" || values.security !== "nopass").map(({ key, label, type: input, placeholder }) => (
                            <label key={key} className={`block text-sm font-semibold ${input === "textarea" || fields[type].length === 1 ? "sm:col-span-2" : ""}`}>{label}
                                {input === "textarea"
                                    ? <textarea rows={3} className={field} maxLength={2953} placeholder={placeholder} value={values[key] ?? ""} onChange={(event) => edit(key, event.currentTarget.value)} />
                                    : <input className={field} type={input || "text"} placeholder={placeholder} maxLength={2200} autoComplete="off"
                                        value={values[key] ?? ""} onChange={(event) => edit(key, event.currentTarget.value)} />}
                            </label>
                        ))}
                    </div>
                    {type === "wifi" && <label className="flex items-center gap-2 text-sm font-semibold">
                        <input type="checkbox" checked={values.hidden === "true"} onChange={(event) => edit("hidden", String(event.currentTarget.checked))} /> Hidden network
                    </label>}
                    {type === "event" && <p className="text-sm text-gray-600">Dates use the local time of the calendar app that opens the code.</p>}
                </section>

                <section className="space-y-3 rounded-xl border border-gray-200 p-4" aria-labelledby="qr-design">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 id="qr-design" className="font-bold text-gray-900">Design and scan settings</h2>
                        <button type="button" className={button} onClick={() => look({ ...DEFAULT_QR_STYLE, logo: undefined })}>Reset design</button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="text-sm font-semibold">Module color<input type="color" value={style.ink} className={`${field} h-10 cursor-pointer`} onChange={(event) => look({ ink: event.currentTarget.value })} /></label>
                        <label className="text-sm font-semibold">Background<input type="color" value={style.paper} className={`${field} h-10 cursor-pointer`} onChange={(event) => look({ paper: event.currentTarget.value })} /></label>
                        <label className="text-sm font-semibold">Module shape<select className={field} value={style.shape} onChange={(event) => look({ shape: event.currentTarget.value as QrStyle["shape"] })}>
                            {SHAPES.map((shape) => <option key={shape}>{shape}</option>)}
                        </select></label>
                        <label className="text-sm font-semibold">Error correction<select className={field} disabled={style.icon !== "None"} value={style.icon === "None" ? style.level : "H"} onChange={(event) => look({ level: event.currentTarget.value as QrStyle["level"] })}>
                            {LEVELS.map((level, index) => <option key={level} value={level}>{["Low (L)", "Medium (M)", "Quartile (Q)", "High (H)"][index]}</option>)}
                        </select></label>
                        <label className="text-sm font-semibold">Center icon<select className={field} value={style.icon} onChange={(event) => look({ icon: event.currentTarget.value as QrIcon })}>
                            {ICONS.map((icon) => <option key={icon}>{icon}</option>)}
                        </select></label>
                        <label className="text-sm font-semibold">Quiet zone · {style.margin} modules<input type="range" className="mt-3 block w-full accent-red-700" min={4} max={10} value={style.margin} onChange={(event) => look({ margin: Number(event.currentTarget.value) })} /></label>
                    </div>
                    {style.icon !== "None" && <p className="text-sm text-gray-600">High error correction is used when a center icon is present.</p>}
                    <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${button}`}>Upload logo
                        <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = "";
                            if (file) void upload(file);
                        }} />
                    </label>
                    {style.icon === "Custom" && !style.logo && <p className="text-sm text-red-800">Choose a PNG, JPG or WebP logo.</p>}
                </section>
            </div>

            <section className="min-w-0 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4" aria-labelledby="qr-preview">
                <h2 id="qr-preview" className="font-bold text-gray-900">QR preview</h2>
                <div ref={preview} className="mx-auto grid aspect-square w-full max-w-xs place-items-center overflow-hidden rounded-lg border border-gray-200 bg-white">
                    {generated.matrix ? <QrArtwork matrix={generated.matrix} style={style} className="block h-auto w-full" />
                        : <p className="px-5 text-center text-sm text-gray-600">{generated.error}</p>}
                </div>
                {!readable && <p className="text-sm text-red-800">Choose darker modules and a lighter background before exporting.</p>}
                <div className="grid grid-cols-2 gap-3">
                    <label className="text-sm font-semibold">File name<input className={field} maxLength={85} value={name} onChange={(event) => setName(event.currentTarget.value)} /></label>
                    <label className="text-sm font-semibold">Size<select className={field} value={size} onChange={(event) => { setSize(Number(event.currentTarget.value)); setNotice(""); }}>
                        {[512, 1024, 2048].map((pixels) => <option key={pixels} value={pixels}>{pixels} px</option>)}
                    </select></label>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button className={action} type="button" disabled={!ready} onClick={() => void output("png")}><Download size={15} aria-hidden="true" /> PNG</button>
                    <button className={button} type="button" disabled={!ready} onClick={() => void output("svg")}>SVG</button>
                    <button className={button} type="button" disabled={!ready} onClick={() => void output("copy")}>Copy image</button>
                    <button className={button} type="button" disabled={!ready} onClick={() => void output("scan")}><ScanLine size={15} aria-hidden="true" /> Scan check</button>
                </div>
                <p className="min-h-5 text-sm text-gray-700" role="status">{busy ? "Working…" : notice}</p>
            </section>
        </fieldset>
    );
}
