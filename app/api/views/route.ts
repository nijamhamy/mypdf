// File location: app/api/views/route.ts
import { getStore } from "@netlify/blobs";
import { NextResponse } from "next/server";
import { TOOLS } from "@/lib/tools";
import { getAllPosts } from "@/lib/blog";

export const dynamic = "force-dynamic";

const openStore = () => getStore({ name: "tool-views", consistency: "strong" });

// ஒரு key நம் tool அல்லது blog post தானா என்று பார்க்கும்
async function isValidKey(key: string) {
    if (TOOLS.some((tool) => tool.id === key)) return true;
    if (!key.startsWith("blog/")) return false;
    const posts = await getAllPosts();
    return posts.some((post) => `blog/${post.slug}` === key);
}

// tools மற்றும் blog posts-இன் views-ஐ கொடுக்கும்
export async function GET() {
    try {
        const store = openStore();
        const { blobs } = await store.list({ prefix: "blog/" });
        const keys = [...TOOLS.map((tool) => tool.id), ...blobs.map((blob) => blob.key)];
        const entries = await Promise.all(
            keys.map(async (key) => {
                const value = await store.get(key);
                return [key, Number(value ?? 0)] as const;
            })
        );
        return NextResponse.json(Object.fromEntries(entries), {
            headers: {
                "Cache-Control": "public, max-age=0, must-revalidate",
                "Netlify-CDN-Cache-Control": "public, durable, s-maxage=60",
            },
        });
    } catch (error) {
        console.error("Failed to read views", error);
        return NextResponse.json({ error: "Unavailable" }, { status: 500 });
    }
}

// ஒரு tool அல்லது blog post-இன் view-ஐ 1 கூட்டும்
export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const slug: unknown = body?.slug;

    if (typeof slug !== "string") {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    try {
        if (!(await isValidKey(slug))) {
            return NextResponse.json({ error: "Unknown page" }, { status: 400 });
        }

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