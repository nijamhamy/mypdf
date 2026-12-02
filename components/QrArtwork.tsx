import { qrMatrix, qrPaths, type QrStyle } from "@/lib/qr-code";

function Icon({ icon, ink, paper, logo }: Pick<QrStyle, "icon" | "ink" | "paper" | "logo">) {
    if (icon === "Custom") return logo ? <image x="1" y="1" width="22" height="22" href={logo} preserveAspectRatio="xMidYMid meet" /> : null;
    if (icon === "Facebook" || icon === "LinkedIn" || icon === "X") {
        const mark = icon === "Facebook" ? "f" : icon === "LinkedIn" ? "in" : "X";
        return <><rect x="1" y="1" width="22" height="22" rx="4" fill={ink} />
            <text x="12" y="12.5" fontFamily="Arial,sans-serif" fontSize={icon === "LinkedIn" ? 14 : 19}
                fontWeight="bold" dominantBaseline="central" textAnchor="middle" fill={paper}>{mark}</text></>;
    }
    if (icon === "YouTube") return <><rect x="1" y="4" width="22" height="16" rx="4" fill={ink} /><path d="M10 8l7 4-7 4z" fill={paper} /></>;
    const marks: Record<string, string> = {
        Instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.8-1.8h.2",
        WhatsApp: "M4 17a9 9 0 1 1 3 3l-4 1zM8 8c0 5 3 8 8 8m-8-8 2-1 1 3-2 1m7 5 1-2-3-1-1 2",
        TikTok: "M13 15V3h3c0 3 2 5 5 5v3c-2 0-4-1-5-2v7a5.5 5.5 0 1 1-5.5-5.5V14a2 2 0 1 0 2.5 1",
        Contact: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2z",
        Location: "M12 22s7-7.2 7-13a7 7 0 1 0-14 0c0 5.8 7 13 7 13Zm0-16a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
        "Wi-Fi": "M2 8a17 17 0 0 1 20 0M5 12a12 12 0 0 1 14 0m-11 4a7 7 0 0 1 8 0m-4 4h.1",
    };
    return <path d={marks[icon]} fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />;
}

export default function QrArtwork({ matrix, style, x, y, size, className }: {
    matrix: ReturnType<typeof qrMatrix>;
    style: QrStyle;
    x?: number; y?: number; size?: number; className?: string;
}) {
    const side = matrix.size + style.margin * 2;
    const paths = qrPaths(matrix, style.shape);
    const iconSize = Math.max(3, Math.min(13, Math.floor(matrix.size * .16)));
    const iconStart = (side - iconSize) / 2;
    return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${side} ${side}`}
        x={x} y={y} width={size} height={size} className={className} aria-label="QR code" role="img">
        <rect width={side} height={side} fill={style.paper} />
        <g transform={`translate(${style.margin} ${style.margin})`} fill={style.ink}>
            <path d={paths.square} shapeRendering="crispEdges" />
            {paths.styled && <path d={paths.styled} />}
        </g>
        {style.icon !== "None" && <>
            <rect x={iconStart - .4} y={iconStart - .4} width={iconSize + .8} height={iconSize + .8} rx=".6" fill={style.paper} />
            <g transform={`translate(${iconStart} ${iconStart}) scale(${iconSize / 24})`}><Icon {...style} /></g>
        </>}
    </svg>;
}
