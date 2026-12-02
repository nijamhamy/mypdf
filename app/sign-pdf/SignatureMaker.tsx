"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Download, ImagePlus, PenLine, Type } from "lucide-react";
import FileDropzone from "@/components/pdf/FileDropzone";
import { drawSignature, type Point, type Signature } from "@/lib/document-scan";
import { drawnSignature, photoSignature, readSignaturePhoto, SIGN_FONTS, signatureOnlyPdf, typedSignature, type SignatureAsset, type SignFont } from "@/lib/pdf-signer";
import { bytesToBlob, downloadBlob } from "@/lib/pdf-utils";
import PdfSignWorkspace from "./PdfSignWorkspace";

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const field = "mt-1 block w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900";
const checker = { backgroundImage: "conic-gradient(#e2e8f0 25%, #fff 0 50%, #e2e8f0 0 75%, #fff 0)", backgroundSize: "18px 18px" };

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
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);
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

    async function exportFile(format: "png" | "pdf") {
        if (!asset || busy) return;
        setBusy(true);
        try {
            const blob = format === "png" ? await (await fetch(asset.png)).blob() : bytesToBlob(await signatureOnlyPdf(asset));
            downloadBlob(blob, `signature.${format}`);
            setNotice(`Signature ${format.toUpperCase()} downloaded.`);
        } catch { setNotice("Could not export the signature. Try again."); }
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
                    {mode === "type" && <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-sm font-semibold">Name or initials<input className={field} dir="auto" value={name} maxLength={70} onChange={(event) => setName(event.target.value)} /></label>
                        <label className="text-sm font-semibold">Writing style<select className={field} value={font} onChange={(event) => setFont(event.target.value as SignFont)}>
                            {SIGN_FONTS.map((option) => <option key={option}>{option}</option>)}
                        </select></label>
                        {name.trim() && <p className="break-all rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-center text-3xl sm:col-span-2"
                            style={{ fontFamily: `"${font}", Georgia, serif`, color }} dir="auto">{name}</p>}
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
                    {(mode !== "photo" || remove && recolor) && <label className="flex items-center gap-3 text-sm font-semibold">Ink color
                        <input type="color" className="h-10 w-14 cursor-pointer rounded-lg border border-gray-300 bg-white p-1" value={color} onChange={(event) => setColor(event.target.value)} />
                    </label>}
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
                        <button className={button} type="button" disabled={!asset} onClick={() => void exportFile("png")}><Download size={16} aria-hidden="true" /> Signature PNG</button>
                        <button className={button} type="button" disabled={!asset} onClick={() => void exportFile("pdf")}>Signature PDF</button>
                    </div>
                    <p className="text-sm text-gray-600">Use PNG to keep transparency. Signature PDF places the signature on an A4 page.</p>
                </div>
            </fieldset>
            <p role="status" className="min-h-5 text-sm text-gray-700">{busy ? "Preparing signature…" : notice}</p>
        </section>
        <PdfSignWorkspace asset={asset} />
    </div>;
}
