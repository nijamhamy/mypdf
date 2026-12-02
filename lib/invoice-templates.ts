const layouts = [
    ["Ledger", "ledger", "#eef2f7"], ["Studio", "studio", "#f1f5f9"],
    ["Letterhead", "letterhead", "#f1f5f9"], ["Frame", "frame", "#f5f2ee"],
    ["Editorial", "editorial", "#f4f2ef"], ["Sidebar", "sidebar", "#edf1f5"],
    ["Ribbon", "ribbon", "#f3f4f6"], ["Grid", "grid", "#f1f5f9"],
    ["Executive", "executive", "#eef2f7"], ["Signature", "signature", "#f6f3ef"],
] as const;

const palettes = [
    ["Navy", "#193652"], ["Burgundy", "#862c49"], ["Forest", "#265748"],
    ["Slate", "#414953"], ["Copper", "#8d472e"],
] as const;

export const INVOICE_TEMPLATES = palettes.flatMap(([palette, accent]) =>
    layouts.map(([label, layout, tint]) => ({
        id: `${layout}-${palette.toLowerCase()}`, name: `${label} ${palette}`, layout, accent, tint,
    })));

export function findInvoiceTemplate(id: string) {
    return INVOICE_TEMPLATES.find((template) => template.id === id);
}

export const INVOICE_STAMPS = ["none", "auto", "paid", "unpaid", "partial"] as const;

export function stampText(stamp: typeof INVOICE_STAMPS[number], total: bigint, paid: bigint, balance: bigint) {
    if (stamp === "none") return "";
    if (stamp === "paid") return "PAID";
    if (stamp === "unpaid") return "UNPAID";
    if (stamp === "partial") return "PARTIALLY PAID";
    if (total === BigInt(0)) return "";
    return balance === BigInt(0) ? "PAID" : paid > BigInt(0) ? "PARTIALLY PAID" : "UNPAID";
}
