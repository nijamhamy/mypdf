"use client";

import { useEffect, useRef, type PointerEvent, type Ref } from "react";
import { dimensions, fontStack, layoutText, type Certificate, type Layer, type Template } from "@/lib/certificate";
import QrArtwork from "@/components/QrArtwork";
import { DEFAULT_QR_STYLE, qrMatrix } from "@/lib/qr-code";

function rays(points: number, outer: number, inner: number, height = outer) {
    return Array.from({ length: points * 2 }, (_, i) => {
        const r = i % 2 === 0 ? 1 : inner / outer;
        const theta = i * Math.PI / points - Math.PI / 2;
        return `${Math.cos(theta) * outer * r},${Math.sin(theta) * height * r}`;
    }).join(" ");
}

export function Frame({ motif, accent, ink }: Pick<Certificate, "motif" | "accent" | "ink">) {
    const corner = "M0 31V0h31M5 23V5h18M10 16v-6h6";
    const corners = ["translate(7 7)", "translate(93 7) scale(-1 1)", "translate(93 93) scale(-1 -1)", "translate(7 93) scale(1 -1)"];
    return (
        <g aria-hidden="true">
            {motif === "classic" && <g fill="none" stroke={accent} strokeWidth=".45">
                <rect x="4" y="4" width="92" height="92" /><rect x="5.4" y="5.4" width="89.2" height="89.2" />
                {corners.map((transform) => <path key={transform} d="M0 15Q0 0 15 0M0 10Q6 6 10 0M0 5Q4 5 5 0" transform={transform} />)}
            </g>}
            {motif === "modern" && <><path d="M0 0H10V100H0Z" fill={ink} /><path d="M10 0H11V100H10Z" fill={accent} /><path d="M87 0H100V15Z M87 100H100V85Z" fill={accent} opacity=".55" /></>}
            {motif === "botanical" && <g fill={accent}>
                {["translate(5 95)", "translate(95 5) rotate(180)"].map((transform) => <g key={transform} transform={transform}>
                    <path d="M0 0Q3 -14 16 -24M0 0Q16 -3 24 -15" fill="none" stroke={accent} strokeWidth=".43" />
                    {[0, 1, 2, 3, 4].map((index) => <g key={index} transform={`translate(${index * 3.6 + 1} ${-index * 4.9 - 4})`}>
                        <path d="M0 0Q-4 -1 -3 -6Q1 -6 0 0M0 0Q1 -5 5 -4Q5 0 0 0" />
                    </g>)}
                </g>)}
                <path d="M9 5H38v.45H9ZM62 94.55h29V95H62Z" />
            </g>}
            {motif === "deco" && <g fill="none" stroke={accent} strokeWidth=".44">
                <rect x="4" y="4" width="92" height="92" />
                {corners.map((transform) => <path key={transform} d={corner} transform={transform} />)}
                <path d="m46 9 4 -3 4 3 -4 3Zm0 82 4 -3 4 3 -4 3Z" />
            </g>}
            {motif === "academic" && <>
                <path d="M0 0H100V7H0ZM0 95H100V100H0Z" fill={ink} />
                <path d="M0 7H100V8H0ZM0 94H100V95H0Z" fill={accent} />
                <path d="M45 7H55V15L50 18L45 15Z" fill={accent} />
                <path d="M47 9H53V14L50 16L47 14Z" fill="none" stroke="#ffffff" strokeWidth=".35" />
            </>}
            {motif === "ribbon" && <>
                <path d="M0 0H100V5H0ZM0 95H100V100H0Z" fill={accent} opacity=".25" />
                <path d="M8 0H17V18L12.5 14L8 18Z M83 100H92V82L87.5 86L83 82Z" fill={accent} />
                <path d="M5 10V90M95 10V90" fill="none" stroke={accent} strokeWidth=".28" />
            </>}
            {motif === "minimal" && <g stroke={accent} fill="none">
                <path d="M25 9H75M25 91H75" strokeWidth=".55" />
                <path d="M9 17V83M91 17V83" opacity=".5" strokeWidth=".22" />
                <circle cx="50" cy="13" r="1.4" fill={accent} stroke="none" />
            </g>}
            {motif === "geometric" && <>
                <path d="M0 0H33L0 31ZM100 100H67L100 69Z" fill={ink} />
                <path d="M0 0H22L0 21ZM100 100H78L100 79Z" fill={accent} />
                <path d="M10 9H90V91H10Z" fill="none" stroke={accent} strokeWidth=".3" />
            </>}
            {motif === "arch" && <g stroke={accent} fill="none" strokeWidth=".44">
                <path d="M9 94V22Q9 7 50 7Q91 7 91 22V94Z" />
                <path d="M11 92V23Q11 10 50 10Q89 10 89 23V92Z" />
                <path d="M40 15H60M44 17H56" />
            </g>}
            {motif === "formal" && <g stroke={accent} fill="none">
                <rect x="5" y="6" width="90" height="88" rx="4" strokeWidth=".6" />
                <rect x="6.5" y="7.5" width="87" height="85" rx="3" strokeWidth=".25" />
                <path d="M37 15H63M37 88H63" strokeWidth=".5" />
                <path d="M47 13L50 11L53 13L50 15Z" fill={accent} stroke="none" />
            </g>}
        </g>
    );
}

export function TemplateThumbnail({ template }: { template: Template }) {
    const wide = template.orientation === "landscape";
    return (
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={`block w-full ${wide ? "aspect-[1.414]" : "aspect-[.707]"}`}>
            <rect width="100" height="100" fill={template.background} />
            <Frame {...template} />
            <text x="50" y="36" textAnchor="middle" fontSize="8" fontFamily="Georgia, serif" fill={template.ink}>CERTIFICATE</text>
            <path d="M33 45H67M26 67H74M24 78H42M58 78H76" stroke={template.ink} strokeWidth=".6" opacity=".55" />
            <text x="50" y="58" textAnchor="middle" fontSize="7" fontFamily="Georgia, serif" fontStyle="italic" fill={template.accent}>Recipient Name</text>
        </svg>
    );
}

function LayerGraphic({ layer, width, height }: { layer: Layer; width: number; height: number }) {
    const w = layer.width * width / 100;
    if (layer.type === "qr") return <QrArtwork matrix={qrMatrix(layer.payload, DEFAULT_QR_STYLE)} style={DEFAULT_QR_STYLE} x={-w / 2} y={-w / 2} size={w} />;
    if (layer.type === "text") {
        const strong = layer.text.match(/\p{L}/u)?.[0] ?? "";
        const direction = layer.direction === "auto" ? /[\u0590-\u08ff\ufb1d-\ufeff]/.test(strong) ? "rtl" : "ltr" : layer.direction;
        const anchor = layer.align === "center" ? "middle" : (layer.align === "left") === (direction === "ltr") ? "start" : "end";
        const lines = layer.text.replace(/\r/g, "").split("\n");
        return (
            <text fill={layer.color} fontFamily={fontStack(layer.font)} fontSize={layer.size} fontWeight={layer.weight}
                fontStyle={layer.italic ? "italic" : "normal"} dominantBaseline="central" textAnchor={anchor} direction={direction}
                xmlSpace="preserve">
                {lines.map((line, index) => <tspan data-max-width={w} key={index}
                    x={layer.align === "left" ? -w / 2 : layer.align === "right" ? w / 2 : 0}
                    y={(index - (lines.length - 1) / 2) * layer.size * 1.24}>{line || " "}</tspan>)}
            </text>
        );
    }
    const h = layer.height * height / 100;
    if (layer.type === "image") return <image x={-w / 2} y={-h / 2} width={w} height={h} href={layer.src}
        preserveAspectRatio={`xMidYMid ${layer.fit === "contain" ? "meet" : "slice"}`} />;
    const colors = { fill: layer.fill, stroke: layer.stroke, strokeWidth: layer.strokeWidth };
    switch (layer.shape) {
        case "ellipse": return <ellipse rx={w / 2} ry={h / 2} {...colors} />;
        case "line": return <line x1={-w / 2} x2={w / 2} {...colors} />;
        case "star": return <polygon points={rays(5, w / 2, w * .21, h / 2)} {...colors} />;
        case "seal": return <g><polygon points={rays(20, w / 2, w * .44, h / 2)} {...colors} />
            <ellipse rx={w * .35} ry={h * .35} fill="none" stroke={layer.stroke} strokeWidth={layer.strokeWidth} /></g>;
        default: return <rect x={-w / 2} y={-h / 2} width={w} height={h} {...colors} />;
    }
}

export default function Artwork({ project, selected, artworkRef, onLayerDown }: {
    project: Certificate; selected?: string; artworkRef?: Ref<SVGSVGElement>;
    onLayerDown?: (event: PointerEvent<SVGGElement>, layer: Layer) => void;
}) {
    const svg = useRef<SVGSVGElement | null>(null);
    const { width, height } = dimensions(project.paper, project.orientation);
    useEffect(() => {
        const update = () => { if (svg.current) layoutText(svg.current); };
        update();
        document.fonts.addEventListener("loadingdone", update);
        return () => document.fonts.removeEventListener("loadingdone", update);
    }, [project]);
    return (
        <svg ref={(element) => {
            svg.current = element;
            if (typeof artworkRef === "function") artworkRef(element);
            else if (artworkRef) artworkRef.current = element;
        }} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} role="img"
            aria-label="Certificate design preview" className="block h-auto w-full select-none bg-white">
            <rect width={width} height={height} fill={project.background} />
            <g transform={`scale(${width / 100} ${height / 100})`}><Frame {...project} /></g>
            {project.layers.map((layer) => {
                const w = layer.width * width / 100;
                const h = layer.type === "text" ? Math.max(24, layer.size * layer.text.split("\n").length * 1.24)
                    : layer.type === "qr" ? w : Math.max(18, layer.height * height / 100);
                return (
                    <g key={layer.id} transform={`translate(${layer.x * width / 100} ${layer.y * height / 100}) rotate(${layer.rotation})`}
                        className={onLayerDown ? layer.locked ? "cursor-default" : "cursor-move" : undefined}
                        onPointerDown={(event) => onLayerDown?.(event, layer)}
                        style={onLayerDown && !layer.locked ? { touchAction: "none" } : undefined}>
                        {onLayerDown && <rect data-editor-only="true" x={-w / 2} y={-h / 2} width={w} height={h} fill="transparent"
                            stroke={selected === layer.id ? "#dc2626" : "none"} strokeWidth="1.5" strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />}
                        <g opacity={layer.opacity / 100}><LayerGraphic layer={layer} width={width} height={height} /></g>
                    </g>
                );
            })}
        </svg>
    );
}
