// File location: components/ToolViewCount.tsx
"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";

type Views = Record<string, number>;

// எல்லா cards-க்கும் சேர்த்து ஒரே ஒரு request
let cache: { time: number; promise: Promise<Views | null> } | null = null;

function loadViews() {
    if (!cache || Date.now() - cache.time > 10_000) {
        cache = {
            time: Date.now(),
            promise: fetch("/api/views", { cache: "no-store" })
                .then((res) => (res.ok ? (res.json() as Promise<Views>) : null))
                .catch(() => null),
        };
    }
    return cache.promise;
}

export default function ToolViewCount({ slug }: { slug: string }) {
    const [count, setCount] = useState<number | null>(null);

    useEffect(() => {
        let active = true;
        // "/merge-pdf" அல்லது "merge-pdf" இரண்டும் வேலை செய்யும்
        const key = slug.replace(/^\/+|\/+$/g, "");

        // views குறையவே குறையாது, அதனால் எப்போதும் பெரிய எண்ணை காட்டு
        const show = (n: number) => {
            if (active) setCount((prev) => Math.max(prev ?? 0, n));
        };

        // இந்த user சமீபத்தில் சேர்த்த புதிய எண் இருந்தால் உடனே காட்டு
        let local = 0;
        try {
            local = Number(sessionStorage.getItem(`viewcount:${key}`)) || 0;
        } catch { }
        if (local > 0) show(local);

        loadViews().then((views) => {
            if (views) show(Number(views[key] ?? 0));
        });

        // இதே page-இல் view சேமிக்கப்பட்டால் உடனே update
        const onCounted = (event: Event) => {
            const detail = (event as CustomEvent<{ slug: string; views: number }>).detail;
            if (detail?.slug === key) show(detail.views);
        };
        window.addEventListener("view-counted", onCounted);

        return () => {
            active = false;
            window.removeEventListener("view-counted", onCounted);
        };
    }, [slug]);

    // load ஆகும் வரை அல்லது error என்றால் எதுவும் காட்டாது
    if (count === null) return null;

    return (
        <span className="inline-flex items-center gap-1 text-sm text-gray-600">
            <Eye className="h-4 w-4" aria-hidden="true" />
            {count.toLocaleString("en-US")} views
        </span>
    );
}