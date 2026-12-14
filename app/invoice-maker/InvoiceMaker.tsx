"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, BookmarkCheck, Copy, Download, FileSpreadsheet, ImagePlus, Plus, Sparkles, Trash2 } from "lucide-react";
import { downloadFile, fileStem, localDraft, readCertificateImage } from "@/lib/certificate-browser";
import {
    blankInvoice, blankItem, calculateInvoice, CURRENCIES, LOCALES, MAX_INVOICE_ITEMS, moneyFormatter,
    parseInvoice, summaryRows, type Discount, type Invoice, type InvoiceItem, type Party,
} from "@/lib/invoice";
import { invoicePageSize, planInvoice, renderInvoiceFile, type InvoicePlan } from "@/lib/invoice-browser";
import TemplateSetup from "./TemplateSetup";

const draftKey = "invoice-maker";
const sellerProfileKey = "mypdf:invoice-seller-profile";

function addDaysToIso(isoDate: string, days: number): string {
    const base = isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? new Date(`${isoDate}T00:00:00`) : new Date();
    base.setDate(base.getDate() + days);
    return [base.getFullYear(), base.getMonth() + 1, base.getDate()]
        .map((v, i) => String(v).padStart(i ? 2 : 4, "0"))
        .join("-");
}

function buildSampleInvoice(kind: "freelance" | "retail"): Invoice {
    const base = initialDraft();
    const due = addDaysToIso(base.issued, 15);
    if (kind === "freelance") {
        return {
            ...base,
            due,
            reference: "PO-2026-408",
            currency: "USD",
            taxMode: "exclusive",
            taxName: "Tax",
            seller: {
                name: "Northstar Digital Studio",
                address: "420 Market Street, Suite 300\nSan Francisco, CA 94105",
                email: "billing@northstardigital.example",
                phone: "+1 415 555 0199",
                taxId: "EIN 84-1234567",
            },
            buyer: {
                name: "Acme Commerce Inc.",
                address: "88 King Street\nAustin, TX 78701",
                email: "accounts@acmecommerce.example",
                phone: "+1 512 555 0144",
                taxId: "",
            },
            items: [
                { ...blankItem(crypto.randomUUID()), description: "UI/UX Redesign & Responsive Prototype", quantity: "18", unit: "Hours", price: "95", taxRate: "8" },
                { ...blankItem(crypto.randomUUID()), description: "Next.js Frontend Implementation & SEO Audit", quantity: "24", unit: "Hours", price: "110", taxRate: "8" },
                { ...blankItem(crypto.randomUUID()), description: "Cloud Deployment & Performance Tuning", quantity: "1", unit: "Job", price: "350", taxRate: "8" },
            ],
            payment: "Bank Transfer · Routing 021000021 · Account 884019283\nPlease include the invoice number as payment reference.",
            notes: "Thank you for your business. Payment is due within 15 days of issue.",
        };
    }
    return {
        ...base,
        due,
        reference: "ORD-7712",
        currency: "USD",
        taxMode: "exclusive",
        taxName: "VAT",
        shipping: "25",
        seller: {
            name: "Harbor Supply Co.",
            address: "19 Industrial Park Rd\nColombo 03",
            email: "sales@harborsupply.example",
            phone: "+94 11 555 0120",
            taxId: "VAT-902184",
        },
        buyer: {
            name: "Greenleaf Cafe & Bakery",
            address: "54 Park Avenue\nKandy",
            email: "orders@greenleaf.example",
            phone: "+94 81 555 0188",
            taxId: "",
        },
        items: [
            { ...blankItem(crypto.randomUUID()), description: "Thermal Receipt Paper Rolls (80mm, Pack of 50)", quantity: "4", unit: "Packs", price: "38", taxRate: "15" },
            { ...blankItem(crypto.randomUUID()), description: "Kraft Takeaway Bags — Medium (Box of 250)", quantity: "3", unit: "Boxes", price: "45", taxRate: "15" },
        ],
        payment: "Bank Transfer or Cash on Delivery.",
        notes: "Goods inspected and delivered in good condition.",
    };
}
const btn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const input = "mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900";
const panel = "space-y-3 rounded-xl border border-gray-200 bg-white p-4";
const currencies = new Intl.DisplayNames(["en"], { type: "currency", fallback: "code" });
const locales = new Intl.DisplayNames(["en"], { type: "language", languageDisplay: "standard" });

function Field({ label, children }: { label: string; children: ReactNode }) {
    return <label className="block min-w-0 text-sm font-semibold text-gray-800">{label}{children}</label>;
}

function Text({ label, value, onChange, max = 120, type = "text", placeholder }: {
    label: string; value: string; onChange: (value: string) => void; max?: number; type?: string; placeholder?: string;
}) {
    return <Field label={label}><input className={input} type={type} maxLength={max}
        value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></Field>;
}

function Decimal({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
    return <Field label={label}><input className={input} inputMode="decimal" value={value} maxLength={18} placeholder="0"
        onChange={(event) => onChange(event.target.value)} /></Field>;
}

function Area({ label, value, onChange, max = 2500, rows = 3 }: {
    label: string; value: string; onChange: (value: string) => void; max?: number; rows?: number;
}) {
    return <Field label={label}><textarea className={input} value={value} maxLength={max} rows={rows}
        dir="auto" onChange={(event) => onChange(event.target.value)} /></Field>;
}

function DiscountFields({ label, discount, currency, change }: {
    label: string; discount: Discount; currency: string; change: (discount: Discount) => void;
}) {
    return <div className="grid gap-2 sm:grid-cols-2">
        <Field label={label}><select className={input} value={discount.kind} onChange={(event) => change({
            kind: event.target.value as Discount["kind"], value: "",
        })}><option value="none">None</option><option value="percent">Percentage</option><option value="fixed">Fixed amount</option></select></Field>
        {discount.kind !== "none" && <Decimal label={discount.kind === "percent" ? "Discount (%)" : `Discount (${currency})`}
            value={discount.value} onChange={(value) => change({ ...discount, value })} />}
    </div>;
}

function PartyFields({ label, party, update }: { label: string; party: Party; update: (patch: Partial<Party>) => void }) {
    return <div className="space-y-3">
        <h3 className="font-bold text-gray-900">{label}</h3>
        <Text label="Business or name" value={party.name} onChange={(name) => update({ name })} />
        <Area label="Address" value={party.address} max={450} rows={2} onChange={(address) => update({ address })} />
        <div className="grid gap-2 sm:grid-cols-2">
            <Text label="Email" value={party.email} type="email" onChange={(email) => update({ email })} />
            <Text label="Phone" value={party.phone} type="tel" onChange={(phone) => update({ phone })} />
        </div>
        <Text label="Tax / registration ID" value={party.taxId} onChange={(taxId) => update({ taxId })} />
    </div>;
}

function initialDraft() {
    const today = new Date();
    const issued = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((value, i) => String(value).padStart(i ? 2 : 4, "0")).join("-");
    return { ...blankInvoice(), issued, number: `INV-${issued.replace(/-/g, "")}-${crypto.randomUUID().slice(0, 4).toUpperCase()}` };
}

export default function InvoiceMaker() {
    const [invoice, setInvoice] = useState(blankInvoice);
    const [ready, setReady] = useState(false);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [storage, setStorage] = useState("");
    const [tab, setTab] = useState<"details" | "items" | "settings">("details");
    const [plan, setPlan] = useState<InvoicePlan>();
    const [page, setPage] = useState(0);
    const [previewError, setPreviewError] = useState("");
    const [rate, setRate] = useState("");
    const canvas = useRef<HTMLCanvasElement>(null);

    const result = useMemo(() => {
        try { return { totals: calculateInvoice(invoice) }; }
        catch (error) { return { error: error instanceof Error ? error.message : "Check the invoice amounts." }; }
    }, [invoice]);
    const totals = result.totals;
    const money = moneyFormatter(invoice.currency, invoice.locale);
    const activePage = Math.min(page, (plan?.pages ?? 1) - 1);
    const [paperWidth, paperHeight] = invoicePageSize(invoice.paper);

    useEffect(() => {
        let mounted = true;
        localDraft(undefined, draftKey).then((saved) => {
            if (mounted) setInvoice(saved ? parseInvoice(saved) : initialDraft());
        }).catch(() => {
            if (mounted) { setInvoice(initialDraft()); setStorage("Device storage is unavailable. Save a project file to keep your changes."); }
        }).finally(() => { if (mounted) setReady(true); });
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        if (!ready) return;
        let mounted = true;
        localDraft(invoice, draftKey).then(() => { if (mounted) setStorage("Draft saved on this device."); })
            .catch(() => { if (mounted) setStorage("Draft storage is unavailable. Save a project file to keep your changes."); });
        return () => { mounted = false; };
    }, [invoice, ready]);

    useEffect(() => {
        if (!totals) return;
        let current = true;
        const timer = window.setTimeout(() => {
            planInvoice(invoice, totals).then((layout) => {
                if (current) { setPlan(layout); setPreviewError(""); }
            }).catch(() => { if (current) setPreviewError("The preview could not be drawn. Check the logo or remove it and retry."); });
        }, 130);
        return () => { current = false; window.clearTimeout(timer); };
    }, [invoice, totals]);

    useEffect(() => {
        if (canvas.current && plan) plan.paint(canvas.current, activePage, 1.4);
    }, [plan, activePage, totals, previewError]);

    function update(patch: Partial<Invoice>) {
        setInvoice((current) => ({ ...current, ...patch }));
        setNotice("");
    }

    function updateItem(id: string, patch: Partial<InvoiceItem>) {
        setInvoice((current) => ({ ...current, items: current.items.map((item) => item.id === id ? { ...item, ...patch } : item) }));
        setNotice("");
    }

    function addItem(copy?: InvoiceItem) {
        if (invoice.items.length >= MAX_INVOICE_ITEMS) return;
        const id = crypto.randomUUID();
        update({ items: [...invoice.items, copy ? { ...copy, id } : blankItem(id)] });
    }

    function reorder(index: number, offset: number) {
        const items = [...invoice.items];
        [items[index], items[index + offset]] = [items[index + offset], items[index]];
        update({ items });
    }

    function applyRate() {
        const items = invoice.items.map((item) => ({ ...item, taxRate: rate }));
        try {
            calculateInvoice({ ...blankInvoice(), items: [{ ...blankItem("rate-check"), taxRate: rate }] });
            update({ items });
            setNotice("Tax rate applied to all items.");
        } catch (error) { setNotice(error instanceof Error ? error.message : "Enter a valid tax rate."); }
    }

    async function changeLogo(file: File) {
        setBusy(true);
        try { update({ logo: (await readCertificateImage(file)).src }); }
        catch (error) { setNotice(error instanceof Error ? error.message : "Could not open that logo."); }
        finally { setBusy(false); }
    }

    async function loadProject(file: File) {
        setBusy(true);
        try {
            if (file.size > 8_000_000) throw new Error("Project file is too large.");
            setInvoice(parseInvoice(JSON.parse(await file.text())));
            setPage(0);
            setTab("details");
            setNotice("Invoice project opened.");
        } catch { setNotice("Choose a valid Invoice Maker project under 8 MB."); }
        finally { setBusy(false); }
    }

    function saveSellerProfile() {
        try {
            localStorage.setItem(
                sellerProfileKey,
                JSON.stringify({ seller: invoice.seller, logo: invoice.logo, currency: invoice.currency, payment: invoice.payment })
            );
            setNotice("Business profile saved on this device for future invoices.");
        } catch {
            setNotice("Could not save business profile to browser storage.");
        }
    }

    function loadSellerProfile() {
        try {
            const raw = localStorage.getItem(sellerProfileKey);
            if (!raw) {
                setNotice("No saved business profile yet. Fill in 'From' details and click Save Business Profile.");
                return;
            }
            const parsed = JSON.parse(raw) as { seller?: Party; logo?: string; currency?: string; payment?: string };
            update({
                ...(parsed.seller ? { seller: { ...invoice.seller, ...parsed.seller } } : {}),
                ...(parsed.logo ? { logo: parsed.logo } : {}),
                ...(parsed.currency ? { currency: parsed.currency } : {}),
                ...(parsed.payment ? { payment: parsed.payment } : {}),
            });
            setNotice("Saved business profile loaded.");
        } catch {
            setNotice("Could not load saved business profile.");
        }
    }

    function exportCsv() {
        if (!totals) return;
        const esc = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
        const rows = [["#", "Description", "Quantity", "Unit", `Unit Price (${invoice.currency})`, "Tax %", `Line Total (${invoice.currency})`].join(",")];
        invoice.items.forEach((item, i) => {
            rows.push(
                [
                    String(i + 1),
                    item.description,
                    item.quantity,
                    item.unit,
                    item.price,
                    item.taxRate,
                    String(totals.lines[i]?.total ?? 0),
                ]
                    .map(esc)
                    .join(",")
            );
        });
        const name = fileStem(invoice.number || "invoice");
        downloadFile(new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" }), `${name}-items.csv`);
        setNotice("Line items exported as CSV.");
    }

    async function copySummary() {
        if (!totals) return;
        const lines = [
            `Invoice: ${invoice.number || "Draft"}`,
            invoice.seller.name ? `From: ${invoice.seller.name}` : "",
            invoice.buyer.name ? `Bill To: ${invoice.buyer.name}` : "",
            invoice.issued ? `Issued: ${invoice.issued}` : "",
            invoice.due ? `Due: ${invoice.due}` : "",
            "",
            ...invoice.items.map(
                (item, i) => `• ${item.description || `Item ${i + 1}`} (${item.quantity || 1} ${item.unit || "x"} @ ${item.price || 0}) = ${money(totals.lines[i]?.total ?? 0)}`
            ),
            "",
            ...summaryRows(invoice, totals).map((r) => `${r.label}: ${money(r.value)}`),
        ].filter((l, idx, arr) => l !== "" || (idx > 0 && arr[idx - 1] !== ""));
        try {
            await navigator.clipboard.writeText(lines.join("\n"));
            setNotice("Invoice summary copied for email or WhatsApp.");
        } catch {
            setNotice("Clipboard access unavailable.");
        }
    }

    async function download(format: "pdf" | "png" | "project") {
        if (busy || (!totals && format !== "project")) return;
        const name = fileStem(invoice.number || "invoice");
        setBusy(true);
        setNotice("");
        try {
            if (format === "project") {
                downloadFile(new Blob([JSON.stringify(invoice)], { type: "application/json" }), `${name}.invoice.json`);
                setNotice("Editable invoice project downloaded.");
            } else if (totals) {
                const file = await renderInvoiceFile(await planInvoice(invoice, totals), format, name);
                downloadFile(file.blob, `${name}.${file.extension}`);
                setNotice(file.extension === "zip" ? "All invoice pages downloaded as PNGs in one ZIP." : `Invoice downloaded as ${file.extension.toUpperCase()}.`);
            }
        } catch { setNotice("The invoice could not be exported. Check the logo and try again."); }
        finally { setBusy(false); }
    }

    return <div className="space-y-4">
        <fieldset disabled={!ready || busy} className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 mr-1">
                        <Sparkles size={13} aria-hidden="true" /> Sample:
                    </span>
                    <button className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-800 hover:border-red-400" type="button" onClick={() => {
                        setInvoice(buildSampleInvoice("freelance")); setPage(0); setNotice("Loaded Freelance / Agency sample invoice.");
                    }}>Freelance</button>
                    <button className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-800 hover:border-red-400" type="button" onClick={() => {
                        setInvoice(buildSampleInvoice("retail")); setPage(0); setNotice("Loaded Retail / Product sample invoice.");
                    }}>Retail / Goods</button>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button className={btn} type="button" onClick={saveSellerProfile}><BookmarkCheck size={15} aria-hidden="true" /> Save my business</button>
                    <button className={btn} type="button" onClick={loadSellerProfile}>Load my business</button>
                    <button className={btn} type="button" onClick={() => {
                        if (!window.confirm("Start a new invoice? Save your current project first if you need it later.")) return;
                        setInvoice(initialDraft()); setPage(0); setTab("details"); setNotice("New invoice started.");
                    }}>New invoice</button>
                    <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${btn}`}>Import JSON
                        <input type="file" accept=".json,application/json" className="sr-only" onChange={(event) => {
                            const file = event.target.files?.[0]; event.target.value = ""; if (file) void loadProject(file);
                        }} />
                    </label>
                    <button className={btn} type="button" onClick={() => void download("project")}>Save JSON</button>
                </div>
            </div>
            <TemplateSetup selected={invoice.template} onSelect={(template) => {
                update({ template: template.id, accent: template.accent });
                setPage(0);
            }} />
            <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,.85fr)]">
                <div className="order-2 min-w-0 space-y-4 lg:order-1">
                    <nav aria-label="Invoice editor sections" className="flex flex-wrap gap-2">
                        {([["details", "Invoice details"], ["items", `Items (${invoice.items.length})`], ["settings", "Totals and payment"]] as const).map(([key, label]) =>
                            <button key={key} type="button" className={tab === key ? primary : btn} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
                    </nav>
                    {tab === "details" && <>
                        <section className={panel} aria-label="Invoice details">
                            <h2 className="font-bold text-gray-900">Invoice details</h2>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Text label="Invoice number" value={invoice.number} onChange={(number) => update({ number })} />
                                <Text label="PO or reference number" value={invoice.reference} onChange={(reference) => update({ reference })} />
                                <Text label="Issue date" type="date" value={invoice.issued} onChange={(issued) => update({ issued })} />
                                <Text label="Due date" type="date" value={invoice.due} onChange={(due) => update({ due })} />
                                <div className="flex flex-wrap items-center gap-1.5 sm:col-span-2">
                                    <span className="text-xs font-semibold text-gray-600">Quick due terms:</span>
                                    {([["Receipt", 0], ["Net 7", 7], ["Net 15", 15], ["Net 30", 30], ["Net 60", 60]] as const).map(([label, days]) => (
                                        <button key={label} type="button" onClick={() => update({ due: addDaysToIso(invoice.issued, days) })}
                                            className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-semibold text-gray-700 hover:border-red-400 hover:bg-red-50">
                                            {label}
                                        </button>
                                    ))}
                                </div>
                                <Field label="Currency"><select className={input} value={invoice.currency} onChange={(event) => update({ currency: event.target.value })}>
                                    {CURRENCIES.map((code) => <option key={code} value={code}>{ready ? `${code} · ${currencies.of(code)}` : code}</option>)}
                                </select></Field>
                                <Field label="Number and date format"><select className={input} value={invoice.locale} onChange={(event) => update({ locale: event.target.value as Invoice["locale"] })}>
                                    {LOCALES.map((locale) => <option key={locale} value={locale}>{ready ? locales.of(locale) : locale}</option>)}
                                </select></Field>
                            </div>
                            <p className="text-sm text-gray-600">Changing the currency keeps the numbers you entered and uses the new currency’s rounding.</p>
                        </section>
                        <section className={`${panel} grid gap-5 sm:grid-cols-2 sm:space-y-0`} aria-label="Seller and customer">
                            <PartyFields label="From" party={invoice.seller} update={(seller) => update({ seller: { ...invoice.seller, ...seller } })} />
                            <PartyFields label="Bill to" party={invoice.buyer} update={(buyer) => update({ buyer: { ...invoice.buyer, ...buyer } })} />
                        </section>
                        <section className={panel} aria-label="Invoice style">
                            <h2 className="font-bold text-gray-900">Appearance</h2>
                            <div className="grid gap-3 sm:grid-cols-3">
                                <Field label="Style"><select className={input} value={invoice.template ? "template" : invoice.theme} onChange={(event) => update({ theme: event.target.value as Invoice["theme"], template: "" })}>
                                    {invoice.template && <option value="template" disabled>Selected template</option>}
                                    <option value="classic">Classic</option><option value="minimal">Minimal</option><option value="bold">Color header</option>
                                </select></Field>
                                <Field label="Paper"><select className={input} value={invoice.paper} onChange={(event) => update({ paper: event.target.value as Invoice["paper"] })}><option>A4</option><option>Letter</option></select></Field>
                                <Field label="Accent color"><input type="color" className={`${input} h-11 cursor-pointer`} value={invoice.accent} onChange={(event) => update({ accent: event.target.value })} /></Field>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${btn}`}><ImagePlus size={16} aria-hidden="true" /> {invoice.logo ? "Replace logo" : "Add business logo"}
                                    <input type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" className="sr-only" onChange={(event) => {
                                        const file = event.target.files?.[0]; event.target.value = ""; if (file) void changeLogo(file);
                                    }} />
                                </label>
                                {invoice.logo && <button className={btn} type="button" onClick={() => update({ logo: "" })}>Remove logo</button>}
                            </div>
                        </section>
                    </>}

                    {tab === "items" && <section className={panel} aria-label="Invoice line items">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="font-bold text-gray-900">Line items</h2>
                            <button className={primary} disabled={invoice.items.length >= MAX_INVOICE_ITEMS} type="button" onClick={() => addItem()}><Plus size={16} aria-hidden="true" /> Add item</button>
                        </div>
                        {invoice.taxMode !== "none" && <div className="flex flex-wrap items-end gap-2 rounded-lg bg-gray-50 p-3">
                            <Decimal label="Tax rate for all items (%)" value={rate} onChange={setRate} />
                            <button className={btn} type="button" onClick={applyRate}>Apply rate</button>
                        </div>}
                        {invoice.items.map((item, index) => <section key={item.id} className="space-y-3 rounded-xl border border-gray-200 p-3" aria-label={`Item ${index + 1}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="font-semibold text-gray-900">Item {index + 1}</h3>
                                <div className="flex gap-1">
                                    <button className={btn} type="button" aria-label={`Move item ${index + 1} up`} disabled={index === 0} onClick={() => reorder(index, -1)}><ArrowUp size={15} aria-hidden="true" /></button>
                                    <button className={btn} type="button" aria-label={`Move item ${index + 1} down`} disabled={index === invoice.items.length - 1} onClick={() => reorder(index, 1)}><ArrowDown size={15} aria-hidden="true" /></button>
                                    <button className={btn} type="button" aria-label={`Duplicate item ${index + 1}`} disabled={invoice.items.length >= MAX_INVOICE_ITEMS} onClick={() => addItem(item)}><Copy size={15} aria-hidden="true" /></button>
                                    <button className={btn} type="button" aria-label={`Remove item ${index + 1}`} disabled={invoice.items.length <= 1} onClick={() => update({ items: invoice.items.filter(({ id }) => id !== item.id) })}><Trash2 size={15} aria-hidden="true" /></button>
                                </div>
                            </div>
                            <Area label="Description" rows={2} max={420} value={item.description} onChange={(description) => updateItem(item.id, { description })} />
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                <Decimal label="Quantity" value={item.quantity} onChange={(quantity) => updateItem(item.id, { quantity })} />
                                <Text label="Unit" max={30} placeholder="Hours, kg, pcs" value={item.unit} onChange={(unit) => updateItem(item.id, { unit })} />
                                <Decimal label={`Unit price (${invoice.currency})`} value={item.price} onChange={(price) => updateItem(item.id, { price })} />
                                {invoice.taxMode !== "none" && <Decimal label="Tax rate (%)" value={item.taxRate} onChange={(taxRate) => updateItem(item.id, { taxRate })} />}
                            </div>
                            <DiscountFields label="Item discount" discount={item.discount} currency={invoice.currency} change={(discount) => updateItem(item.id, { discount })} />
                            {totals && <p className="text-right text-sm font-semibold text-gray-800">Line total {money(totals.lines[index].total)}</p>}
                        </section>)}
                        {invoice.items.length >= MAX_INVOICE_ITEMS && <p className="text-sm text-gray-600">This invoice has reached the {MAX_INVOICE_ITEMS}-item limit.</p>}
                    </section>}

                    {tab === "settings" && <>
                        <section className={panel} aria-label="Taxes and adjustments">
                            <h2 className="font-bold text-gray-900">Tax, discounts and adjustments</h2>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Field label="Tax treatment"><select className={input} value={invoice.taxMode} onChange={(event) => update({ taxMode: event.target.value as Invoice["taxMode"] })}>
                                    <option value="exclusive">Add tax to prices</option><option value="inclusive">Prices include tax</option><option value="none">No tax</option>
                                </select></Field>
                                {invoice.taxMode !== "none" && <Text label="Tax label" max={25} value={invoice.taxName} placeholder="Tax, VAT, GST" onChange={(taxName) => update({ taxName })} />}
                            </div>
                            <DiscountFields label="Invoice discount" discount={invoice.discount} currency={invoice.currency} change={(discount) => update({ discount })} />
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Decimal label={`Shipping (${invoice.currency})`} value={invoice.shipping} onChange={(shipping) => update({ shipping })} />
                                {invoice.taxMode !== "none" && <Decimal label="Shipping tax (%)" value={invoice.shippingTax} onChange={(shippingTax) => update({ shippingTax })} />}
                                <Decimal label={`Amount already paid (${invoice.currency})`} value={invoice.paid} onChange={(paid) => update({ paid })} />
                            </div>
                            <p className="text-sm text-gray-600">The invoice discount is distributed across discounted items before tax. Shipping is calculated separately.</p>
                        </section>
                        <section className={panel} aria-label="Payment and terms">
                            <h2 className="font-bold text-gray-900">Payment and terms</h2>
                            <Area label="Payment instructions" value={invoice.payment} onChange={(payment) => update({ payment })} />
                            <Area label="Notes or terms" value={invoice.notes} onChange={(notes) => update({ notes })} />
                        </section>
                    </>}
                </div>

                <section className="order-1 min-w-0 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4 lg:order-2" aria-labelledby="invoice-preview">
                    <h2 id="invoice-preview" tabIndex={-1} className="scroll-mt-24 font-bold text-gray-900">Invoice preview</h2>
                    <Field label="Payment stamp"><select className={input} value={invoice.stamp} onChange={(event) => update({ stamp: event.target.value as Invoice["stamp"] })}>
                        <option value="none">No stamp</option><option value="auto">Automatic from balance</option>
                        <option value="paid">Paid</option><option value="unpaid">Unpaid</option><option value="partial">Partially paid</option>
                    </select></Field>
                    {result.error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{result.error}</p>
                        : previewError ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{previewError}</p>
                            : <div className="mx-auto max-w-lg overflow-hidden border border-gray-200 bg-white shadow-sm" style={{ aspectRatio: paperWidth / paperHeight }}>
                                <canvas className="block h-auto w-full" ref={canvas} role="img" aria-label={`Invoice preview, page ${activePage + 1}`} />
                            </div>}
                    {totals && (plan?.pages ?? 1) > 1 && <div className="flex items-center justify-between gap-2 text-sm">
                        <button className={btn} type="button" disabled={activePage <= 0} onClick={() => setPage(activePage - 1)}>Previous</button>
                        <span>Page {activePage + 1} of {plan?.pages}</span>
                        <button className={btn} type="button" disabled={activePage >= (plan?.pages ?? 1) - 1} onClick={() => setPage(activePage + 1)}>Next</button>
                    </div>}
                    {totals && <dl className="space-y-1 rounded-lg border border-gray-200 bg-white p-3 text-sm text-gray-700">
                        {summaryRows(invoice, totals).map(({ label, value, strong }) => <div key={label} className={`flex justify-between gap-3 break-words ${strong ? "font-bold text-gray-900" : ""}`}>
                            <dt>{label}</dt><dd className="min-w-0 text-right">{money(value)}</dd>
                        </div>)}
                    </dl>}
                    <div className="flex flex-wrap gap-2">
                        <button className={primary} disabled={!totals} type="button" onClick={() => void download("pdf")}><Download size={16} aria-hidden="true" /> PDF</button>
                        <button className={btn} disabled={!totals} type="button" onClick={() => void download("png")}>PNG</button>
                        <button className={btn} disabled={!totals} type="button" onClick={exportCsv}><FileSpreadsheet size={15} aria-hidden="true" /> CSV</button>
                        <button className={btn} disabled={!totals} type="button" onClick={() => void copySummary()}><Copy size={15} aria-hidden="true" /> Copy summary</button>
                    </div>
                    <p className="text-sm text-gray-600">For a multi-page invoice, Download PNG saves one image per page in a ZIP.</p>
                </section>
            </div>
        </fieldset>
        <p role="status" className="min-h-5 text-sm text-gray-700">{busy ? "Preparing your file…" : notice || storage || "Opening local draft…"}</p>
    </div>;
}
