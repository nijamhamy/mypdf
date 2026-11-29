import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
    const secret = req.nextUrl.searchParams.get("secret");

    if (!process.env.REVALIDATE_SECRET || secret !== process.env.REVALIDATE_SECRET) {
        return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }

    revalidateTag("blogger", "max"); // Next.js 16 needs the second argument
    revalidatePath("/blogs", "layout"); // /blogs, /blogs/[slug], /blogs/label/... all together
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}