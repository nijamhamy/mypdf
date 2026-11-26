// File location: components/ToolViewTracker.tsx
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/lib/tools";

export default function ToolViewTracker() {
    const pathname = usePathname();

    useEffect(() => {
        const slug = pathname.replace(/^\/+|\/+$/g, "");
        if (!TOOLS.some((tool) => tool.id === slug)) return;

        // ஒரே tab-இல் refresh செய்தால் மீண்டும் count ஆகாது
        const storageKey = `viewed:${slug}`;
        try {
            if (sessionStorage.getItem(storageKey)) return;
            sessionStorage.setItem(storageKey, "1");
        } catch {
            // storage block ஆனாலும் count செய்யலாம்
        }

        const forget = () => {
            try {
                sessionStorage.removeItem(storageKey);
            } catch { }
        };

        fetch("/api/views", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug }),
            keepalive: true,
        })
            .then((res) => {
                if (!res.ok) forget();
            })
            .catch(forget);
    }, [pathname]);

    return null;
}