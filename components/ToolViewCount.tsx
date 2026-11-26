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

        loadViews().then((views) => {
            if (active && views) setCount(Number(views[key] ?? 0));
        });

        return () => {
            active = false;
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