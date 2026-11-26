// File location: app/template.tsx
import type { ReactNode } from "react";
import ToolViewTracker from "@/components/ToolViewTracker";

export default function Template({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <ToolViewTracker />
        </>
    );
}