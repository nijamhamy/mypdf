// File location: components/ToolViewTracker.tsx
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/lib/tools";

export default function ToolViewTracker() {
    const pathname = usePathname();

    useEffect(() => {
        let path = pathname.replace(/^\/+|\/+$/g, "");
        try {
            path = decodeURIComponent(path);
        } catch { }

        // tool page அல்லது blog post (/blogs/xyz) மட்டும் count ஆகும்
        const post = path.match(/^blogs\/([^/]+)$/);
        const slug = post ? `blog/${post[1]}` : path;
        if (!post && !TOOLS.some((tool) => tool.id === slug)) return;

        // இன்று இந்த tool ஏற்கனவே count ஆகியிருந்தால் மீண்டும் அனுப்பாது
        const day = new Date().toISOString().slice(0, 10);
        const storageKey = `viewed:${slug}`;
        try {
            if (localStorage.getItem(storageKey) === day) return;
            localStorage.setItem(storageKey, day);
        } catch {
            // storage block ஆனாலும் server தடுக்கும்
        }

        const forget = () => {
            try {
                localStorage.removeItem(storageKey);
            } catch { }
        };

        fetch("/api/views", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug }),
            keepalive: true,
        })
            .then(async (res) => {
                if (!res.ok) {
                    forget();
                    return;
                }
                // புதிய எண்ணை உடனே காட்ட, browser-இல் வைத்து எல்லா counters-க்கும் தெரிவி
                const data = await res.json().catch(() => null);
                if (typeof data?.views === "number") {
                    try {
                        sessionStorage.setItem(`viewcount:${slug}`, String(data.views));
                    } catch { }
                    window.dispatchEvent(
                        new CustomEvent("view-counted", { detail: { slug, views: data.views } })
                    );
                }
            })
            .catch(forget);
    }, [pathname]);

    return null;
}