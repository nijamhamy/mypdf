import { NextRequest, NextResponse } from "next/server";

const ALLOWED_TARGETS = new Set(["ar", "ta", "es", "fr", "hi", "de", "pt"]);
const SEPARATOR = "\n<<<MYPDF_SEP>>>\n";

async function translateBatch(texts: string[], target: string): Promise<string[]> {
  if (texts.length === 0) return [];
  const joined = texts.join(SEPARATOR);
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(joined)}`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
    },
    next: { revalidate: 86400 },
  });

  if (!res.ok) {
    return texts;
  }

  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    return texts;
  }

  const translatedFull = (data[0] as unknown[])
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
    .join("");

  const parts = translatedFull.split(/\s*<<<\s*MYPDF_SEP\s*>>>\s*/i);
  if (parts.length !== texts.length) {
    // Fallback: translate individually if separator count drifted
    const singles = await Promise.all(
      texts.map(async (item) => {
        try {
          const singleUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(item)}`;
          const r = await fetch(singleUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
          if (!r.ok) return item;
          const d = (await r.json()) as unknown;
          if (!Array.isArray(d) || !Array.isArray(d[0])) return item;
          return (
            (d[0] as unknown[])
              .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
              .join("")
              .trim() || item
          );
        } catch {
          return item;
        }
      })
    );
    return singles;
  }

  return parts.map((p, i) => p.trim() || texts[i]);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { target?: string; texts?: unknown };
    const target = typeof body.target === "string" ? body.target.trim().toLowerCase() : "";
    if (!ALLOWED_TARGETS.has(target)) {
      return NextResponse.json({ error: "Unsupported target language" }, { status: 400 });
    }
    if (!Array.isArray(body.texts)) {
      return NextResponse.json({ error: "texts must be an array" }, { status: 400 });
    }

    const cleanTexts = body.texts
      .slice(0, 60)
      .map((t) => (typeof t === "string" ? t.trim().slice(0, 1200) : ""));

    // Group into character-safe chunks (~1800 chars each) so URL length stays well under limits
    const batches: Array<{ indices: number[]; items: string[] }> = [];
    let curIndices: number[] = [];
    let curItems: string[] = [];
    let curLen = 0;

    cleanTexts.forEach((txt, idx) => {
      if (!txt) return;
      if (curItems.length >= 12 || curLen + txt.length > 1600) {
        if (curItems.length > 0) batches.push({ indices: curIndices, items: curItems });
        curIndices = [];
        curItems = [];
        curLen = 0;
      }
      curIndices.push(idx);
      curItems.push(txt);
      curLen += txt.length + SEPARATOR.length;
    });
    if (curItems.length > 0) batches.push({ indices: curIndices, items: curItems });

    const out = [...cleanTexts];
    const results = await Promise.all(batches.map((b) => translateBatch(b.items, target)));
    batches.forEach((b, bIdx) => {
      const translated = results[bIdx];
      b.indices.forEach((origIdx, i) => {
        out[origIdx] = translated[i] ?? cleanTexts[origIdx];
      });
    });

    return NextResponse.json(
      { translations: out },
      {
        headers: {
          "Cache-Control": "public, max-age=3600, s-maxage=86400",
        },
      }
    );
  } catch {
    return NextResponse.json({ error: "Translation request failed" }, { status: 500 });
  }
}
