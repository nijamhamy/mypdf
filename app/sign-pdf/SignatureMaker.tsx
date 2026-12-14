"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { BookmarkPlus, Copy, Download, ImagePlus, PenLine, Trash2, Type } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { drawSignature, type Point, type Signature } from "@/lib/document-scan";
import { drawnSignature, photoSignature, readSignaturePhoto, SIGN_FONTS, signatureOnlyPdf, typedSignature, type SignatureAsset, type SignFont } from "@/lib/pdf-signer";
import { bytesToBlob, downloadBlob } from "@/lib/pdf-utils";
import PdfSignWorkspace from "./PdfSignWorkspace";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const field = "mt-1 block w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900";
const checker = { backgroundImage: "conic-gradient(#e2e8f0 25%, #fff 0 50%, #e2e8f0 0 75%, #fff 0)", backgroundSize: "18px 18px" };
const VAULT_KEY = "mypdf:saved-signatures";
const INK_PRESETS = [
    { name: "Legal Blue", hex: "#172d52" },
    { name: "Classic Black", hex: "#111827" },
    { name: "Royal Blue", hex: "#1d4ed8" },
    { name: "Crimson", hex: "#991b1b" },
    { name: "Forest Green", hex: "#065f46" },
] as const;

type SavedSig = SignatureAsset & { id: string; label: string };

function strokesToSvg(strokes: Signature, color: string, weight: number): string {
    const w = 900;
    const h = 300;
    const sw = Math.max(2, Math.round(weight * h));
    const paths = strokes
        .filter((s) => s.length > 0)
        .map((s) => {
            const pts = s.map((p) => `${(p.x * w).toFixed(1)},${(p.y * h).toFixed(1)}`);
            return `<polyline fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(" ")}" />`;
        })
        .join("\n  ");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">\n  ${paths}\n</svg>`;
}

export default function SignatureMaker() {
    const [mode, setMode] = useState<"draw" | "type" | "photo">("draw");
    const [color, setColor] = useState("#172d52");
    const [weight, setWeight] = useState(.024);
    const [name, setName] = useState("");
    const [font, setFont] = useState<SignFont>(SIGN_FONTS[0]);
    const [photo, setPhoto] = useState<HTMLCanvasElement>();
    const [threshold, setThreshold] = useState(231);
    const [remove, setRemove] = useState(true);
    const [recolor, setRecolor] = useState(false);
    const [strokes, setStrokes] = useState<Signature>([]);
    const [asset, setAsset] = useState<SignatureAsset>();
    const [vault, setVault] = useState<SavedSig[]>([]);
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let active = true;
        Promise.resolve().then(() => {
            if (!active) return;
            try {
                const raw = localStorage.getItem(VAULT_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed)) setVault(parsed.slice(0, 4));
                }
            } catch {
                // ignore storage errors
            }
        });
        return () => { active = false; };
    }, []);
    const drawn = useRef<HTMLCanvasElement>(null);
    const pointer = useRef<number | null>(null);
    const fontsReady = useRef<Promise<void>>(Promise.resolve());
    const hasSignature = mode === "draw" ? !!strokes.length : mode === "type" ? !!name.trim() : !!photo;

    useEffect(() => {
        if (mode !== "type") return;
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = "https://fonts.googleapis.com/css2?family=Caveat&family=Dancing+Script&family=Great+Vibes&display=swap";
        fontsReady.current = new Promise<void>((resolve) => {
            css.onload = css.onerror = () => resolve();
        });
        document.head.append(css);
        return () => css.remove();
    }, [mode]);

    useEffect(() => {
        const canvas = drawn.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawSignature(ctx, strokes, 0, 0, canvas.width, canvas.height, color, weight);
    }, [mode, weight, color, strokes]);

    function locate(event: PointerEvent<HTMLCanvasElement>): Point {
        const bounds = event.currentTarget.getBoundingClientRect();
        const clip = (value: number) => Math.min(.99, Math.max(.01, value));
        return { x: clip((event.clientX - bounds.left) / bounds.width), y: clip((event.clientY - bounds.top) / bounds.height) };
    }

    async function openPhoto(file: File) {
        setBusy(true);
        setNotice("");
        try { setPhoto(await readSignaturePhoto(file)); }
        catch (error) { setNotice(error instanceof Error ? error.message : "Could not open this image."); }
        finally { setBusy(false); }
    }

    async function create() {
        if (!hasSignature || busy) return;
        setBusy(true);
        setNotice("");
        try {
            if (mode === "type") await fontsReady.current;
            const output = mode === "draw" ? drawnSignature(strokes, color, weight)
                : mode === "type" ? await typedSignature(name, font, color)
                    : photoSignature(photo!, remove, threshold, remove && recolor ? color : undefined);
            setAsset(output);
            setNotice("Signature ready to download or place on a PDF.");
        } catch (error) { setNotice(error instanceof Error ? error.message : "Could not create this signature."); }
        finally { setBusy(false); }
    }

    function saveToVault() {
        if (!asset) return;
        const entry: SavedSig = {
            ...asset,
            id: crypto.randomUUID(),
            label: mode === "type" && name.trim() ? name.trim().slice(0, 24) : `Signature ${vault.length + 1}`,
        };
        const next = [entry, ...vault].slice(0, 4);
        setVault(next);
        try {
            localStorage.setItem(VAULT_KEY, JSON.stringify(next));
            setNotice("Signature saved to this device for quick reuse.");
        } catch {
            setNotice("Browser storage is full — download the PNG to save it.");
        }
    }

    function removeFromVault(id: string) {
        const next = vault.filter((item) => item.id !== id);
        setVault(next);
        try {
            localStorage.setItem(VAULT_KEY, JSON.stringify(next));
        } catch {
            // ignore
        }
    }

    async function exportFile(format: "png" | "pdf" | "svg" | "copy") {
        if (!asset || busy) return;
        setBusy(true);
        try {
            if (format === "svg") {
                const svg = strokesToSvg(strokes, color, weight);
                downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "signature.svg");
                setNotice("Vector signature SVG downloaded.");
                return;
            }
            if (format === "copy") {
                const blob = await (await fetch(asset.png)).blob();
                await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
                setNotice("Transparent signature copied to clipboard.");
                return;
            }
            const blob = format === "png" ? await (await fetch(asset.png)).blob() : bytesToBlob(await signatureOnlyPdf(asset));
            downloadBlob(blob, `signature.${format}`);
            setNotice(`Signature ${format.toUpperCase()} downloaded.`);
        } catch { setNotice(format === "copy" ? "Clipboard copy unavailable. Download the PNG instead." : "Could not export the signature. Try again."); }
        finally { setBusy(false); }
    }

    return <div className="space-y-7">
        <section aria-labelledby="signature-create-heading" className="space-y-4">
            <h2 id="signature-create-heading" className="text-xl font-bold text-gray-900">Create a signature</h2>
            <fieldset disabled={busy} className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,.8fr)]">
                <div className="min-w-0 space-y-4 rounded-xl border border-gray-200 p-4">
                    <nav aria-label="Signature method" className="flex flex-wrap gap-2">
                        {([["draw", "Draw", PenLine], ["type", "Type", Type], ["photo", "Upload photo", ImagePlus]] as const).map(([id, label, Icon]) =>
                            <button key={id} type="button" aria-pressed={mode === id} className={mode === id ? primary : button}
                                onClick={() => { setMode(id); setNotice(""); }}><Icon size={16} aria-hidden="true" /> {label}</button>)}
                    </nav>
                    {mode === "draw" && <>
                        <p id="signature-pad-help" className="text-sm text-gray-700">Draw with a finger, mouse or stylus. Use Type to sign with a keyboard.</p>
                        <canvas ref={drawn} width={900} height={300} aria-labelledby="signature-pad-help"
                            className="block aspect-[3/1] w-full touch-none rounded-lg border-2 border-dashed border-gray-300 bg-gray-50"
                            onPointerDown={(event) => {
                                if (event.button !== 0 || pointer.current !== null) return;
                                pointer.current = event.pointerId;
                                event.currentTarget.setPointerCapture(event.pointerId);
                                const point = locate(event);
                                setStrokes((current) => [...current, [point, { x: point.x + .0005, y: point.y }]]);
                            }}
                            onPointerMove={(event) => {
                                if (event.pointerId !== pointer.current) return;
                                const point = locate(event);
                                setStrokes((current) => [...current.slice(0, -1), [...(current.at(-1) ?? []), point]]);
                            }}
                            onLostPointerCapture={() => { pointer.current = null; }} />
                        <div className="flex flex-wrap gap-2">
                            <button className={button} type="button" disabled={!strokes.length} onClick={() => setStrokes((current) => current.slice(0, -1))}>Undo stroke</button>
                            <button className={button} type="button" disabled={!strokes.length} onClick={() => setStrokes([])}>Clear drawing</button>
                        </div>
                        <label className="block text-sm font-semibold">Stroke thickness
                            <input type="range" className="mt-2 block w-full accent-red-700" min={.008} max={.055} step={.001} value={weight} onChange={(event) => setWeight(event.target.valueAsNumber)} />
                        </label>
                    </>}
                    {mode === "type" && <div className="space-y-3">
                        <label className="block text-sm font-semibold">Name or initials<input className={field} dir="auto" placeholder="Type your full name or initials" value={name} maxLength={70} onChange={(event) => setName(event.target.value)} /></label>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {SIGN_FONTS.map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    aria-pressed={font === option}
                                    onClick={() => setFont(option)}
                                    className={`rounded-xl border px-3 py-3 text-center transition ${
                                        font === option ? "border-red-600 bg-red-50 ring-1 ring-red-600" : "border-gray-200 bg-gray-50 hover:border-red-300"
                                    }`}
                                >
                                    <span className="block truncate text-2xl" style={{ fontFamily: `"${option}", Georgia, serif`, color }} dir="auto">
                                        {name.trim() || "Your Signature"}
                                    </span>
                                    <span className="mt-1 block text-[11px] font-semibold text-gray-500">{option}</span>
                                </button>
                            ))}
                        </div>
                    </div>}
                    {mode === "photo" && <>
                        <FileDropzone label={photo ? "Replace signature photo" : "Choose a photo of your signature"} compact={!!photo}
                            accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" multiple={false} reportRejected
                            onFiles={(files, rejected) => {
                                if (busy) return;
                                if (files[0]) void openPhoto(files[0]);
                                else if (rejected) setNotice("Choose a JPG, PNG or WebP image.");
                            }} />
                        <p className="text-sm text-gray-600">Photograph dark ink on plain white paper in even light.</p>
                        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={remove} onChange={(event) => setRemove(event.target.checked)} /> Remove light background</label>
                        {remove && <>
                            <label className="block text-sm font-semibold">Background threshold · {threshold}
                                <input type="range" className="mt-2 block w-full accent-red-700" min={110} max={254} value={threshold} onChange={(event) => setThreshold(event.target.valueAsNumber)} />
                            </label>
                            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={recolor} onChange={(event) => setRecolor(event.target.checked)} /> Change ink color</label>
                        </>}
                    </>}
                    {(mode !== "photo" || remove && recolor) && (
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-gray-800">Ink:</span>
                            {INK_PRESETS.map((ink) => (
                                <button
                                    key={ink.hex}
                                    type="button"
                                    title={ink.name}
                                    aria-label={`Set ink color to ${ink.name}`}
                                    onClick={() => setColor(ink.hex)}
                                    className={`size-7 rounded-full border-2 transition ${color.toLowerCase() === ink.hex ? "scale-110 border-red-600 ring-2 ring-red-200" : "border-white shadow"}`}
                                    style={{ backgroundColor: ink.hex }}
                                />
                            ))}
                            <input type="color" aria-label="Custom ink color" className="h-8 w-10 cursor-pointer rounded-lg border border-gray-300 bg-white p-0.5" value={color} onChange={(event) => setColor(event.target.value)} />
                        </div>
                    )}
                    <button className={primary} type="button" disabled={!hasSignature} onClick={() => void create()}>Create signature</button>
                </div>
                <div className="min-w-0 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <h3 className="font-bold text-gray-900">Signature preview</h3>
                    <div aria-label="Created signature" className="grid min-h-40 place-items-center rounded-lg border border-gray-200 p-4" style={checker}>
                        {asset ? <div role="img" aria-label="Created signature on a checkerboard background"
                            className="w-full max-w-sm bg-contain bg-center bg-no-repeat" style={{ height: "8rem", backgroundImage: `url("${asset.png}")` }} />
                            : <p className="rounded bg-white px-3 py-2 text-sm text-gray-700">Create a signature to preview and download it.</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button className={button} type="button" disabled={!asset} onClick={() => void exportFile("png")}><Download size={15} aria-hidden="true" /> PNG</button>
                        <button className={button} type="button" disabled={!asset} onClick={() => void exportFile("pdf")}>PDF</button>
                        {mode === "draw" && strokes.length > 0 && (
                            <button className={button} type="button" disabled={!asset} onClick={() => void exportFile("svg")}>SVG</button>
                        )}
                        <button className={button} type="button" disabled={!asset} onClick={() => void exportFile("copy")}><Copy size={15} aria-hidden="true" /> Copy</button>
                        <button className={button} type="button" disabled={!asset} onClick={saveToVault}><BookmarkPlus size={15} aria-hidden="true" /> Save</button>
                    </div>
                    {vault.length > 0 && (
                        <div className="space-y-2 border-t border-gray-200 pt-3">
                            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Saved on this device ({vault.length}/4)</p>
                            <div className="grid grid-cols-2 gap-2">
                                {vault.map((saved) => (
                                    <div key={saved.id} className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1.5">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setAsset({ png: saved.png, width: saved.width, height: saved.height });
                                                setNotice(`Loaded saved signature "${saved.label}".`);
                                            }}
                                            className="min-w-0 flex-1 text-left"
                                            title={`Use ${saved.label}`}
                                        >
                                            <div className="h-8 w-full bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url("${saved.png}")` }} />
                                            <span className="block truncate text-center text-[11px] font-semibold text-gray-700">{saved.label}</span>
                                        </button>
                                        <button type="button" aria-label={`Delete ${saved.label}`} onClick={() => removeFromVault(saved.id)} className="rounded p-1 text-gray-500 hover:bg-red-50 hover:text-red-700">
                                            <Trash2 size={13} aria-hidden="true" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <p className="text-sm text-gray-600">Use PNG to keep transparency. Signature PDF places the signature on an A4 page.</p>
                </div>
            </fieldset>
            <p role="status" className="min-h-5 text-sm text-gray-700">{busy ? "Preparing signature…" : notice}</p>
        </section>
        <PdfSignWorkspace asset={asset} />
    </div>;
}
