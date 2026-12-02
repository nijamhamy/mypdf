"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { LayoutTemplate, X } from "lucide-react";

export default function DesignDrawer({ title, count, previewId, children }: {
    title: string; count: number; previewId: string; children: (choose: () => void) => ReactNode;
}) {
    const id = useId();
    const dialog = useRef<HTMLDialogElement>(null);
    const chosen = useRef(false);
    const [open, setOpen] = useState(false);
    return <>
        <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={id}
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left text-sm font-semibold text-gray-900 hover:border-red-500"
            onClick={() => { if (!dialog.current?.open) { dialog.current?.showModal(); setOpen(true); } }}>
            <span className="flex items-center gap-2"><LayoutTemplate size={18} className="text-red-700" aria-hidden="true" /> Template Setup</span>
            <span className="font-normal text-gray-600">{count} designs</span>
        </button>
        <dialog id={id} aria-labelledby={`${id}-title`} ref={dialog}
            onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
            onClose={() => {
                setOpen(false);
                if (!chosen.current) return;
                chosen.current = false;
                const preview = document.getElementById(previewId);
                preview?.focus({ preventScroll: true });
                preview?.scrollIntoView({ block: "start", behavior: "instant" });
            }}
            className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-md overflow-hidden border-l border-gray-200 bg-white p-0 shadow-2xl backdrop:bg-gray-950/45">
            <div className="flex h-full flex-col">
                <header className="flex items-center justify-between gap-3 border-b border-gray-200 p-4">
                    <h2 id={`${id}-title`} className="text-lg font-bold text-gray-900">{title}</h2>
                    <button type="button" aria-label="Close templates" onClick={() => dialog.current?.close()}
                        className="grid size-10 place-items-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100">
                        <X size={18} aria-hidden="true" />
                    </button>
                </header>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-gray-50 p-4">
                    {open && children(() => { chosen.current = true; dialog.current?.close(); })}
                </div>
            </div>
        </dialog>
    </>;
}
