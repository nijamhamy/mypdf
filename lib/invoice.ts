export const CURRENCIES = "AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BOV BRL BSD BTN BWP BYN BZD CAD CDF CHE CHF CHW CLF CLP CNY COP COU CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MXV MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD USN UYI UYU UYW UZS VED VES VND VUV WST XAF XCD XCG XOF XPF YER ZAR ZMW ZWG".split(" ");
export const LOCALES = ["en-US", "en-GB", "en-IN", "ta-IN", "hi-IN", "ar-SA", "fr-FR", "de-DE", "es-ES", "pt-BR", "ja-JP", "zh-CN"] as const;
export const MAX_INVOICE_ITEMS = 250;
import { INVOICE_STAMPS, INVOICE_TEMPLATES } from "./invoice-templates";

export type Discount = { kind: "none" | "percent" | "fixed"; value: string };
export type Party = { name: string; address: string; email: string; phone: string; taxId: string };
export type InvoiceItem = {
    id: string; description: string; quantity: string; unit: string;
    price: string; discount: Discount; taxRate: string;
};
export type Invoice = {
    version: 1; number: string; reference: string; issued: string; due: string;
    currency: string; locale: typeof LOCALES[number]; paper: "A4" | "Letter";
    taxMode: "none" | "exclusive" | "inclusive"; taxName: string;
    seller: Party; buyer: Party; items: InvoiceItem[]; discount: Discount;
    shipping: string; shippingTax: string; paid: string;
    notes: string; payment: string; logo: string; accent: string;
    theme: "classic" | "minimal" | "bold";
    template: string;
    stamp: typeof INVOICE_STAMPS[number];
};

export function blankItem(id: string): InvoiceItem {
    return { id, description: "", quantity: "1", unit: "", price: "", discount: { kind: "none", value: "" }, taxRate: "" };
}

export function blankInvoice(): Invoice {
    const party = { name: "", address: "", email: "", phone: "", taxId: "" };
    return {
        version: 1, number: "", reference: "", issued: "", due: "", currency: "USD", locale: "en-US", paper: "A4",
        taxMode: "exclusive", taxName: "Tax", seller: { ...party }, buyer: { ...party }, items: [blankItem("item-1")],
        discount: { kind: "none", value: "" }, shipping: "", shippingTax: "", paid: "", notes: "", payment: "", logo: "",
        accent: "#a6192e", theme: "classic", template: "", stamp: "none",
    };
}

const zero = BigInt(0);
const two = BigInt(2);
const ten = BigInt(10);
const hundred = BigInt(100);
const power = (digits: number) => ten ** BigInt(digits);
const scale = BigInt(1_000_000);
const percentScale = scale * hundred;
const minimum = (a: bigint, b: bigint) => a < b ? a : b;

export function currencyDigits(currency: string) {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

function decimal(input: string, label: string) {
    const value = input.trim().replace(",", ".");
    if (!value) return zero;
    if (!/^(?:\d{1,10}(?:\.\d{0,6})?|\.\d{1,6})$/.test(value)) {
        throw new Error(`${label} must be a non-negative number with up to 10 whole and 6 decimal digits.`);
    }
    const [whole, fraction = ""] = value.split(".");
    return BigInt(whole || "0") * scale + BigInt(fraction.padEnd(6, "0"));
}

function round(numerator: bigint, denominator: bigint) {
    return (numerator * two + denominator) / (denominator * two);
}

function rate(value: string, label: string) {
    const parsed = decimal(value, label);
    if (parsed > percentScale) throw new Error(`${label} must be between 0% and 100%.`);
    return parsed;
}

function discountAmount(discount: Discount, amount: bigint, unit: bigint, label: string) {
    if (discount.kind === "none") return zero;
    if (discount.kind === "percent") return round(amount * rate(discount.value, label), percentScale);
    const fixed = round(decimal(discount.value, label) * unit, scale);
    if (fixed > amount) throw new Error(`${label} cannot exceed the amount it applies to.`);
    return fixed;
}

// Allocate the invoice discount in whole minor units. This preserves the exact invoice sum.
function allocate(amounts: bigint[], total: bigint, discount: bigint) {
    if (!discount || !total) return amounts.map(() => zero);
    const parts = amounts.map((amount, index) => ({ index, amount: amount * discount / total, remainder: amount * discount % total }));
    const remaining = Number(discount - parts.reduce((sum, part) => sum + part.amount, zero));
    const priority = [...parts].sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1);
    for (const part of priority.slice(0, remaining)) part.amount++;
    return parts.map(({ amount }) => amount);
}

export function calculateInvoice(invoice: Invoice) {
    const digits = currencyDigits(invoice.currency);
    const unit = power(digits);
    const money = (value: string, label: string) => round(decimal(value, label) * unit, scale);
    const rows = invoice.items.map((item, index) => {
        const label = `Item ${index + 1}`;
        const quantity = decimal(item.quantity, `${label} quantity`);
        const price = decimal(item.price, `${label} unit price`);
        const gross = round(quantity * price * unit, scale * scale);
        const discount = discountAmount(item.discount, gross, unit, `${label} discount`);
        const taxRate = invoice.taxMode === "none" ? zero : rate(item.taxRate, `${label} tax rate`);
        return { item, gross, discount, taxRate, beforeInvoiceDiscount: gross - discount };
    });
    const subtotal = rows.reduce((sum, row) => sum + row.gross, zero);
    const lineDiscount = rows.reduce((sum, row) => sum + row.discount, zero);
    const eligible = subtotal - lineDiscount;
    const invoiceDiscount = discountAmount(invoice.discount, eligible, unit, "Invoice discount");
    const shares = allocate(rows.map((row) => row.beforeInvoiceDiscount), eligible, invoiceDiscount);
    const taxOf = (amount: bigint, taxRate: bigint) => round(amount * taxRate,
        invoice.taxMode === "inclusive" ? percentScale + taxRate : percentScale);
    const lines = rows.map((row, index) => {
        const basis = row.beforeInvoiceDiscount - shares[index];
        const tax = taxOf(basis, row.taxRate);
        return { ...row, invoiceDiscount: shares[index], basis, tax, total: basis + (invoice.taxMode === "exclusive" ? tax : zero) };
    });
    const shipping = money(invoice.shipping, "Shipping");
    const shippingRate = invoice.taxMode === "none" ? zero : rate(invoice.shippingTax, "Shipping tax");
    const shippingTax = taxOf(shipping, shippingRate);
    const breakdown = new Map<bigint, bigint>();
    for (const { tax, taxRate } of [...lines, { tax: shippingTax, taxRate: shippingRate }]) {
        if (tax) breakdown.set(taxRate, (breakdown.get(taxRate) ?? zero) + tax);
    }
    const tax = shippingTax + lines.reduce((sum, line) => sum + line.tax, zero);
    const total = eligible - invoiceDiscount + shipping + (invoice.taxMode === "exclusive" ? tax : zero);
    const paid = money(invoice.paid, "Amount paid");
    return {
        digits, lines, subtotal, lineDiscount, invoiceDiscount, shipping, breakdown, tax, total, paid,
        balance: total - minimum(total, paid), overpayment: paid - minimum(total, paid),
    };
}

export type InvoiceTotals = ReturnType<typeof calculateInvoice>;

export function moneyFormatter(currency: string, locale: string) {
    const digits = currencyDigits(currency);
    const unit = power(digits);
    const formatter = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "code" });
    const numeral = new Intl.NumberFormat(locale, { useGrouping: false });
    return (value: bigint) => {
        const absolute = value < zero ? -value : value;
        const integral = absolute / unit;
        const whole = value < zero ? integral === zero ? -0 : -integral : integral;
        const fraction = (absolute % unit).toString().padStart(digits, "0");
        return formatter.formatToParts(whole).map((part) => part.type === "fraction"
            ? [...fraction].map((digit) => numeral.format(Number(digit))).join("") : part.value).join("");
    };
}

export function formatRate(value: bigint, locale: string) {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(Number(value) / Number(scale));
}

export function summaryRows(invoice: Invoice, totals: InvoiceTotals) {
    const rows: { label: string; value: bigint; strong?: boolean }[] = [{ label: "Subtotal", value: totals.subtotal }];
    if (totals.lineDiscount) rows.push({ label: "Item discounts", value: -totals.lineDiscount });
    if (totals.invoiceDiscount) rows.push({ label: "Invoice discount", value: -totals.invoiceDiscount });
    if (totals.shipping) rows.push({ label: "Shipping", value: totals.shipping });
    for (const [rateValue, value] of totals.breakdown) {
        rows.push({ label: `${invoice.taxName || "Tax"} · ${formatRate(rateValue, invoice.locale)}%${invoice.taxMode === "inclusive" ? " included" : ""}`, value });
    }
    rows.push({ label: "Total", value: totals.total, strong: true });
    if (totals.paid) rows.push({ label: "Amount paid", value: -totals.paid });
    rows.push({ label: "Balance due", value: totals.balance, strong: true });
    if (totals.overpayment) rows.push({ label: "Overpayment", value: totals.overpayment });
    return rows;
}

export function parseInvoice(input: unknown): Invoice {
    const object = (value: unknown) => {
        if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid invoice project.");
        return value as Record<string, unknown>;
    };
    const text = (value: unknown, max = 120) => {
        if (typeof value !== "string" || value.length > max) throw new Error("Invalid invoice field.");
        return value;
    };
    const choice = <T extends string>(value: unknown, choices: readonly T[]) => {
        if (!choices.includes(value as T)) throw new Error("Invalid invoice setting.");
        return value as T;
    };
    const party = (value: unknown): Party => {
        const p = object(value);
        return { name: text(p.name), address: text(p.address, 450), email: text(p.email), phone: text(p.phone), taxId: text(p.taxId) };
    };
    const discount = (value: unknown): Discount => {
        const d = object(value);
        return { kind: choice(d.kind, ["none", "percent", "fixed"]), value: text(d.value, 18) };
    };
    const data = object(input);
    if (data.version !== 1 || !Array.isArray(data.items) || !data.items.length || data.items.length > MAX_INVOICE_ITEMS) {
        throw new Error("Invalid invoice project version or item count.");
    }
    const ids = new Set<string>();
    const items = data.items.map((value): InvoiceItem => {
        const row = object(value);
        const id = text(row.id);
        if (!id || ids.has(id)) throw new Error("Duplicate item.");
        ids.add(id);
        return { id, description: text(row.description, 420), quantity: text(row.quantity, 18), price: text(row.price, 18),
            unit: text(row.unit, 30), discount: discount(row.discount), taxRate: text(row.taxRate, 18) };
    });
    const date = (value: unknown) => {
        const str = text(value, 10);
        if (str && (!/^\d{4}-\d{2}-\d{2}$/.test(str) || Number.isNaN(Date.parse(str)) || new Date(str).toISOString().slice(0, 10) !== str)) {
            throw new Error("Invalid invoice date.");
        }
        return str;
    };
    const logo = text(data.logo, 6_000_000);
    if (logo && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(logo)) throw new Error("Invalid invoice logo.");
    const accent = text(data.accent, 7);
    if (!/^#[a-f0-9]{6}$/i.test(accent)) throw new Error("Invalid invoice color.");
    return {
        version: 1, number: text(data.number), reference: text(data.reference), issued: date(data.issued), due: date(data.due),
        currency: choice(data.currency, CURRENCIES), locale: choice(data.locale, LOCALES), paper: choice(data.paper, ["A4", "Letter"]),
        taxMode: choice(data.taxMode, ["none", "exclusive", "inclusive"]), taxName: text(data.taxName, 25),
        seller: party(data.seller), buyer: party(data.buyer), items, discount: discount(data.discount), shipping: text(data.shipping, 18),
        shippingTax: text(data.shippingTax, 18), paid: text(data.paid, 18), notes: text(data.notes, 2500),
        payment: text(data.payment, 2500), logo, accent, theme: choice(data.theme, ["classic", "minimal", "bold"]),
        template: data.template === undefined ? "" : choice(data.template, ["", ...INVOICE_TEMPLATES.map(({ id }) => id)]),
        stamp: data.stamp === undefined ? "none" : choice(data.stamp, INVOICE_STAMPS),
    };
}
