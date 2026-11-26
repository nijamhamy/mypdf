// File location: app/api/views/route.ts
import { getStore } from "@netlify/blobs";
import { NextResponse } from "next/server";
import { TOOLS } from "@/lib/tools";

export const dynamic = "force-dynamic";

const openStore = () => getStore({ name: "tool-views", consistency: "strong" });
const noCache = { headers: { "Cache-Control": "no-store" } };

// எல்லா tools-இன் views-ஐ கொடுக்கும்
export async function GET() {
    try {
        const store = openStore();
        const entries = await Promise.all(
            TOOLS.map(async (tool) => {
                const value = await store.get(tool.id);
                return [tool.id, Number(value ?? 0)] as const;
            })
        );
        return NextResponse.json(Object.fromEntries(entries), noCache);
    } catch (error) {
        console.error("Failed to read views", error);
        return NextResponse.json({ error: "Unavailable" }, { status: 500 });
    }
}

// ஒரு tool-இன் view-ஐ 1 கூட்டும்
export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const slug: unknown = body?.slug;

    if (typeof slug !== "string" || !TOOLS.some((tool) => tool.id === slug)) {
        return NextResponse.json({ error: "Invalid tool" }, { status: 400 });
    }

    try {
        const store = openStore();

        // ஒரே நேரத்தில் பலர் வந்தால் count தொலையாமல் இருக்க மீண்டும் முயற்சி
        for (let attempt = 0; attempt < 5; attempt++) {
            const current = await store.getWithMetadata(slug);
            const views = Number(current?.data ?? 0) + 1;

            const { modified } = await store.set(
                slug,
                String(views),
                current?.etag ? { onlyIfMatch: current.etag } : { onlyIfNew: true }
            );

            if (modified) return NextResponse.json({ slug, views });
        }
        return NextResponse.json({ error: "Busy" }, { status: 503 });
    } catch (error) {
        console.error("Failed to save view", error);
        return NextResponse.json({ error: "Unavailable" }, { status: 500 });
    }
}