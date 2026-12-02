import QRCode from "qrcode";

export const QR_TYPES = {
    url: "Website", text: "Plain text", social: "Social profile", whatsapp: "WhatsApp",
    contact: "Contact card", location: "Location", wifi: "Wi-Fi",
    email: "Email", phone: "Phone", sms: "SMS", event: "Calendar event",
} as const;
export type QrType = keyof typeof QR_TYPES;
export const SOCIAL = {
    Facebook: "https://www.facebook.com/", Instagram: "https://www.instagram.com/",
    LinkedIn: "https://www.linkedin.com/in/", YouTube: "https://www.youtube.com/@",
    TikTok: "https://www.tiktok.com/@", X: "https://x.com/",
} as const;
export type Social = keyof typeof SOCIAL;
export const ICONS = ["None", "Facebook", "Instagram", "WhatsApp", "LinkedIn", "YouTube", "TikTok", "X", "Contact", "Location", "Wi-Fi", "Custom"] as const;
export type QrIcon = typeof ICONS[number];
export const SHAPES = ["Square", "Rounded", "Dots"] as const;
export const LEVELS = ["L", "M", "Q", "H"] as const;
export type QrStyle = {
    ink: string; paper: string; margin: number;
    shape: typeof SHAPES[number]; level: typeof LEVELS[number]; icon: QrIcon; logo?: string;
};
export const DEFAULT_QR_STYLE: QrStyle = { ink: "#111827", paper: "#ffffff", margin: 4, shape: "Square", level: "M", icon: "None" };

export function defaultQrIcon(type: QrType, platform: Social): QrIcon {
    switch (type) {
        case "social": return platform;
        case "whatsapp": return "WhatsApp";
        case "contact": return "Contact";
        case "location": return "Location";
        case "wifi": return "Wi-Fi";
        default: return "None";
    }
}

function required(value: string, label: string) {
    if (!value.trim()) throw new Error(`Enter ${label}.`);
    return value.trim();
}

function webUrl(raw: string) {
    const value = required(raw, "a website address");
    try {
        const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) && !/^[\w.-]+:\d+(?:\/|$)/.test(value) ? value : `https://${value}`);
        if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password) throw new Error();
        return url.href;
    } catch { throw new Error("Enter a valid HTTP or HTTPS address."); }
}

function phone(raw: string) {
    const value = raw.trim().replace(/[\s().-]/g, "");
    if (!/^\+?[\d]{5,15}$/.test(value)) throw new Error("Enter a phone number with 5–15 digits. Include the country code when possible.");
    return value;
}

const escaped = (value: string) => value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const wifiEscape = (value: string) => value.replace(/[\\;,:"]/g, "\\$&");

function eventTime(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) throw new Error("Choose valid start and end dates.");
    return value.replace(/[-:]/g, "") + "00";
}

export function qrPayload(type: QrType, data: Record<string, string>, platform: Social = "Instagram") {
    const v = (key: string) => data[key] ?? "";
    switch (type) {
        case "url": return webUrl(v("url"));
        case "text": return v("text").trim() ? v("text") : required(v("text"), "some text");
        case "social": {
            const value = required(v("social"), "a profile link or handle");
            if (/^https?:\/\//i.test(value)) return webUrl(value);
            const handle = value.replace(/^@/, "");
            if (!/^[\p{L}\p{N}_.-]+$/u.test(handle)) throw new Error("Enter a handle or paste the full profile link.");
            return SOCIAL[platform] + encodeURIComponent(handle);
        }
        case "whatsapp": {
            const number = phone(v("phone")).replace(/^\+/, "");
            if (!/^[1-9]\d{6,14}$/.test(number)) throw new Error("Enter a WhatsApp number with its international country code.");
            return `https://wa.me/${number}${v("message") ? `?text=${encodeURIComponent(v("message"))}` : ""}`;
        }
        case "contact": {
            const name = required(v("name"), "a contact name");
            const fields = [["ORG", v("organization")], ["TITLE", v("job")], ["TEL", v("phone") ? phone(v("phone")) : ""],
                ["EMAIL", v("email").trim()], ["URL", v("url") ? webUrl(v("url")) : ""]];
            return ["BEGIN:VCARD", "VERSION:3.0", `N:${escaped(name)};;;;`, `FN:${escaped(name)}`,
                ...fields.filter(([, value]) => value).map(([key, value]) => `${key}:${escaped(value)}`), "END:VCARD"].join("\r\n");
        }
        case "location": {
            const latitude = Number(required(v("latitude"), "a latitude"));
            const longitude = Number(required(v("longitude"), "a longitude"));
            if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) throw new Error("Latitude must be from −90 to 90 and longitude from −180 to 180.");
            return `https://www.google.com/maps/search/?api=1&query=${latitude}%2C${longitude}`;
        }
        case "wifi": {
            const auth = v("security") || "WPA";
            if (!["WPA", "WEP", "nopass"].includes(auth)) throw new Error("Choose the Wi-Fi security type.");
            return `WIFI:T:${auth};S:${wifiEscape(required(v("ssid"), "the network name"))};${auth === "nopass" ? "" : `P:${wifiEscape(v("password") || required("", "the Wi-Fi password"))};`}H:${v("hidden") === "true" ? "true" : "false"};;`;
        }
        case "email": {
            const address = required(v("email"), "an email address");
            if (!/^[^\s@?,#]+@[^\s@?,#]+\.[^\s@?,#]+$/.test(address)) throw new Error("Enter a valid email address.");
            const email = address.split("@").map(encodeURIComponent).join("@");
            const parts = ([["subject", v("subject")], ["body", v("message")]] as const).filter(([, value]) => value);
            return `mailto:${email}${parts.length ? "?" + parts.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&") : ""}`;
        }
        case "phone": return `tel:${phone(v("phone"))}`;
        case "sms": return `SMSTO:${phone(v("phone"))}:${v("message")}`;
        case "event": {
            const title = required(v("title"), "an event title");
            const start = eventTime(v("start"));
            const end = eventTime(v("end"));
            if (end <= start) throw new Error("The event must end after it starts.");
            return ["BEGIN:VEVENT", `SUMMARY:${escaped(title)}`, `DTSTART:${start}`, `DTEND:${end}`,
                ...(v("place") ? [`LOCATION:${escaped(v("place"))}`] : []), "END:VEVENT"].join("\r\n");
        }
    }
}

export function qrMatrix(text: string, style: Pick<QrStyle, "level" | "icon">) {
    if (!text.trim()) throw new Error("Enter content to generate a QR code.");
    if (new TextEncoder().encode(text).length > 2953) throw new Error("This content is too long. Use shorter text or a link.");
    try {
        return QRCode.create(text, { errorCorrectionLevel: style.icon === "None" ? style.level : "H" }).modules;
    } catch {
        throw new Error("This content does not fit at the selected correction level. Shorten it or remove the icon.");
    }
}

export function contrastRatio(dark: string, light: string) {
    const luminance = (color: string) => [1, 3, 5].reduce((sum, at, i) => {
        const value = parseInt(color.slice(at, at + 2), 16) / 255;
        return sum + (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i];
    }, 0);
    return (luminance(light) + 0.05) / (luminance(dark) + 0.05);
}

export function qrPaths(matrix: ReturnType<typeof qrMatrix>, shape: QrStyle["shape"]) {
    const square: string[] = [];
    const styled: string[] = [];
    for (let y = 0; y < matrix.size; y++) {
        for (let x = 0; x < matrix.size; x++) {
            if (!matrix.get(y, x)) continue;
            if (shape === "Square" || matrix.isReserved(y, x)) { square.push(`M${x} ${y}h1v1h-1z`); continue; }
            if (shape === "Dots") {
                styled.push(`M${x + .5} ${y + .06}a.44 .44 0 1 1 0 .88a.44 .44 0 1 1 0 -.88z`);
                continue;
            }
            styled.push(`M${x + .2} ${y}h.6q.2 0 .2 .2v.6q0 .2 -.2 .2h-.6q-.2 0 -.2 -.2v-.6q0 -.2 .2 -.2z`);
        }
    }
    return { square: square.join(""), styled: styled.join("") };
}
