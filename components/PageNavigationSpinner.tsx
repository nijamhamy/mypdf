"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const MIN_VISIBLE_MS = 180;
const MAX_VISIBLE_MS = 15_000;

export default function PageNavigationSpinner() {
    const pathname = usePathname();
    const startedAt = useRef<number | null>(null);
    const hideTimer = useRef<number | undefined>(undefined);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        function hide() {
            window.clearTimeout(hideTimer.current);
            startedAt.current = null;
            setVisible(false);
        }

        if (startedAt.current !== null) {
            window.clearTimeout(hideTimer.current);
            const remaining = Math.max(0, MIN_VISIBLE_MS - (performance.now() - startedAt.current));
            hideTimer.current = window.setTimeout(hide, remaining);
        }

        function handleClick(event: MouseEvent) {
            if (event.defaultPrevented || event.button !== 0 ||
                event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

            const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
            if (!(link instanceof HTMLAnchorElement) ||
                link.hasAttribute("download") || (link.target && link.target !== "_self")) return;

            const destination = new URL(link.href);
            if (destination.origin !== window.location.origin ||
                destination.pathname === window.location.pathname) return;

            window.clearTimeout(hideTimer.current);
            startedAt.current = performance.now();
            setVisible(true);
            hideTimer.current = window.setTimeout(hide, MAX_VISIBLE_MS);
        }

        document.addEventListener("click", handleClick, true);
        window.addEventListener("pageshow", hide);
        return () => {
            document.removeEventListener("click", handleClick, true);
            window.removeEventListener("pageshow", hide);
            window.clearTimeout(hideTimer.current);
        };
    }, [pathname]);

    if (!visible) return null;

    return (
        <div role="status" className="pointer-events-none fixed inset-0 z-[60] grid place-items-center">
            <span className="sr-only">Loading page</span>
            <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-lg ring-1 ring-gray-900/10">
                <span className="h-8 w-8 rounded-full border-[3px] border-red-100 border-t-red-700 motion-safe:animate-spin" />
            </span>
        </div>
    );
}
