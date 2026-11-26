// File location: app/api/views/route.ts
import { createHash } from "crypto";
import { getStore } from "@netlify/blobs";
import { NextResponse } from "next/server";
import { TOOLS } from "@/lib/tools";
import { getAllPosts } from "@/lib/blog";

export const dynamic = "force-dynamic";

const openStore = () => getStore({ name: "tool-views", consistency: "strong" });
const openDedupeStore = () => getStore({ name: "view-dedupe", consistency: "strong" });

// இன்றைய நாள் (UTC), எ.கா. 2026-11-26
const today = () => new Date().toISOString().slice(0, 10);

// IP + browser + நாள் + tool சேர்த்து ஒரு வழி code (IP-ஐ நேரடியாகச் சேமிக்காது)
function visitorCode(request: Request, slug: string, day: string) {
    const ip =
        request.headers.get("x-nf-client-connection-ip") ||
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown";
    const agent = request.headers.get("user-agent") || "";
    return createHash("sha256")
        .update(`${process.env.VIEW_SALT ?? ""}|${day}|${slug}|${ip}|${agent}`)
        .digest("hex");
}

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

// ஒரு tool அல்லது blog post-இன் view-ஐ 1 கூட்டும் (ஒரு user-க்கு, ஒரு tool-க்கு, ஒரு நாளுக்கு ஒருமுறை)
export async function POST(request: Request) {
    const body = await request.json().catch(() => null);
    const slug: unknown = body?.slug;

    if (typeof slug !== "string") {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    // பொதுவான bots-ஐ நிராகரி
    const agent = request.headers.get("user-agent") || "";
    if (!agent || /bot|crawl|spider|slurp|headless|curl|wget|python|node-fetch|axios/i.test(agent)) {
        return NextResponse.json({ slug, counted: false });
    }

    try {
        if (!(await isValidKey(slug))) {
            return NextResponse.json({ error: "Unknown page" }, { status: 400 });
        }

        const store = openStore();
        const dedupe = openDedupeStore();
        const day = today();
        const dedupeKey = `${day}/${visitorCode(request, slug, day)}`;

        // இன்று இந்த user இந்த tool-ஐ ஏற்கனவே count செய்திருந்தால் நிறுத்து
        const { modified: isNewToday } = await dedupe.set(dedupeKey, "1", { onlyIfNew: true });
        if (!isNewToday) {
            const existing = Number((await store.get(slug)) ?? 0);
            return NextResponse.json({ slug, views: existing, counted: false });
        }

        // ஒரே நேரத்தில் பலர் வந்தால் count தொலையாமல் இருக்க மீண்டும் முயற்சி
        for (let attempt = 0; attempt < 5; attempt++) {
            const current = await store.getWithMetadata(slug);
            const views = Number(current?.data ?? 0) + 1;

            const { modified } = await store.set(
                slug,
                String(views),
                current?.etag ? { onlyIfMatch: current.etag } : { onlyIfNew: true }
            );

            if (modified) return NextResponse.json({ slug, views, counted: true });
        }

        // கூட்ட முடியவில்லை என்றால், மீண்டும் முயற்சிக்க அனுமதி
        await dedupe.delete(dedupeKey);
        return NextResponse.json({ error: "Busy" }, { status: 503 });
    } catch (error) {
        console.error("Failed to save view", error);
        return NextResponse.json({ error: "Unavailable" }, { status: 500 });
    }
}