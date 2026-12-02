"use client";

import { useEffect, useRef, useState } from "react";
import { Check, LayoutTemplate, X } from "lucide-react";
import { blankInvoice, blankItem, calculateInvoice, type Invoice } from "@/lib/invoice";
import { planInvoice } from "@/lib/invoice-browser";
import { INVOICE_TEMPLATES } from "@/lib/invoice-templates";

type Template = typeof INVOICE_TEMPLATES[number];
const example = blankInvoice();
const sample: Invoice = {
    ...example,
    number: "INV-1042",
    reference: "PO-238",
    issued: "2026-06-02",
    due: "2026-06-16",
    seller: { ...example.seller, name: "Northline Studio", address: "18 Market Street\nColombo 00300", email: "billing@example.com" },
    buyer: { ...example.buyer, name: "Hawthorn & Co.", address: "42 Grove Lane\nLondon W1" },
    items: [
        { ...blankItem("design"), description: "Brand design and art direction", quantity: "2", unit: "days", price: "425", taxRate: "8" },
        { ...blankItem("print"), description: "Printed presentation materials", quantity: "25", unit: "pcs", price: "6.4", taxRate: "8" },
        { ...blankItem("delivery"), description: "Print preparation and delivery", quantity: "1", price: "55", taxRate: "8" },
    ],
    paid: "250",
    payment: "Bank transfer\nInclude the invoice number as your reference.",
};
const totals = calculateInvoice(sample);

function Thumbnail({ template }: { template: Template }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        let mounted = true;
        const draw = () => {
            void planInvoice({ ...sample, template: template.id, accent: template.accent }, totals).then((plan) => {
                if (mounted) plan.paint(canvas, 0, .65);
            }).catch(() => {});
        };
        if (typeof IntersectionObserver === "undefined") {
            draw();
            return () => { mounted = false; };
        }
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry?.isIntersecting) return;
            observer.disconnect();
            draw();
        });
        observer.observe(canvas);
        return () => { mounted = false; observer.disconnect(); };
    }, [template]);
    return <canvas ref={ref} aria-hidden="true" width={388} height={547} className="mx-auto block aspect-[595/842] w-full max-w-[230px] bg-white shadow-sm" />;
}

export default function TemplateSetup({ selected, onSelect }: { selected: string; onSelect: (template: Template) => void }) {
    const [open, setOpen] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const goToPreview = useRef(false);

    function selectTemplate(template: Template) {
        onSelect(template);
        goToPreview.current = true;
        dialog.current?.close();
    }

    function finishClose() {
        setOpen(false);
        if (!goToPreview.current) return;
        goToPreview.current = false;
        const preview = document.getElementById("invoice-preview");
        preview?.focus({ preventScroll: true });
        preview?.scrollIntoView({ block: "start", behavior: "instant" });
    }

    return (
        <section aria-label="Invoice template setup" className="rounded-xl border border-gray-200 bg-white">
            <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls="invoice-template-options"
                className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left font-semibold text-gray-900 hover:bg-gray-50"
                onClick={() => {
                    if (!dialog.current || dialog.current.open) return;
                    dialog.current.showModal();
                    setOpen(true);
                }}>
                <span className="flex items-center gap-2"><LayoutTemplate size={18} className="text-red-700" aria-hidden="true" /> Template Setup</span>
                <span className="text-sm font-normal text-gray-600">{INVOICE_TEMPLATES.length} designs</span>
            </button>
            <dialog ref={dialog} id="invoice-template-options" aria-labelledby="invoice-template-title"
                onClose={finishClose}
                onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
                className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-md overflow-hidden border-l border-gray-200 bg-white p-0 shadow-2xl backdrop:bg-gray-950/45">
                <div className="flex h-full flex-col">
                    <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-4 py-4 sm:px-5">
                        <div>
                            <h2 id="invoice-template-title" className="text-lg font-bold text-gray-900">Invoice templates</h2>
                            <p className="mt-1 text-sm text-gray-600">Choose a design to apply it to your invoice.</p>
                        </div>
                        <button type="button" aria-label="Close templates" onClick={() => dialog.current?.close()}
                            className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100">
                            <X size={19} aria-hidden="true" />
                        </button>
                    </header>
                    <div aria-label="Template designs" className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-gray-50 p-3 sm:p-4">
                        {open && <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            {INVOICE_TEMPLATES.map((template) => {
                                const active = selected === template.id;
                                return <button key={template.id} type="button" aria-pressed={active} onClick={() => selectTemplate(template)}
                                    className={`min-w-0 overflow-hidden rounded-xl border bg-white text-left focus-visible:ring-2 focus-visible:ring-red-700 ${active ? "border-red-700 ring-1 ring-red-700" : "border-gray-200 hover:border-red-500"}`}>
                                    <div className="bg-gray-100 p-2 sm:p-3"><Thumbnail template={template} /></div>
                                    <span className="flex min-h-11 items-center justify-between gap-1 px-2 py-2 text-xs font-semibold text-gray-800 sm:px-3 sm:text-sm">
                                        {template.name}{active && <Check size={16} className="shrink-0 text-red-700" aria-hidden="true" />}
                                    </span>
                                </button>;
                            })}
                        </div>}
                    </div>
                </div>
            </dialog>
        </section>
    );
}
