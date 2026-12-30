import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { closePdfJsDocument, loadPdfJsDocument } from "@/lib/pdf-render";

export type CardType = "definition" | "qa" | "concept" | "cloze";

export interface StudyCard {
  id: string;
  front: string;
  back: string;
  page: number;
  type: CardType;
  mastered?: boolean;
}

export interface FlashcardExtractOptions {
  maxCards: number;
  includeDefinitions: boolean;
  includeQa: boolean;
  includeHeadings: boolean;
  includeCloze: boolean;
}

export const DEFAULT_FLASHCARD_OPTIONS: FlashcardExtractOptions = {
  maxCards: 60,
  includeDefinitions: true,
  includeQa: true,
  includeHeadings: true,
  includeCloze: false,
};

export function cardUid(): string {
  return `card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function cleanText(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

export async function extractFlashcardsFromPdf(
  buffer: ArrayBuffer,
  options: FlashcardExtractOptions,
  onProgress?: (pct: number) => void
): Promise<{ pageCount: number; cards: StudyCard[]; isLikelyScanned: boolean }> {
  const doc = await loadPdfJsDocument(buffer);
  try {
    const pageCount = doc.numPages;
    const scanLimit = Math.min(pageCount, 80);
    const cards: StudyCard[] = [];
    const seenFront = new Set<string>();
    let totalSpans = 0;

    const pushCard = (front: string, back: string, page: number, type: CardType) => {
      if (cards.length >= options.maxCards) return;
      const f = cleanText(front);
      const b = cleanText(back);
      if (f.length < 4 || b.length < 10) return;
      const key = f.toLowerCase().slice(0, 60);
      if (seenFront.has(key)) return;
      seenFront.add(key);
      cards.push({
        id: cardUid(),
        front: f.slice(0, 180),
        back: b.slice(0, 380),
        page,
        type,
      });
    };

    for (let p = 1; p <= scanLimit; p++) {
      if (cards.length >= options.maxCards) break;
      const page = await doc.getPage(p);
      const content = await page.getTextContent();

      const rows = new Map<number, { texts: string[]; maxSize: number }>();
      const sizes: number[] = [];

      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        totalSpans++;
        const y = Math.round((item.transform[5] ?? 0) / 3) * 3;
        const sz = Math.abs(item.transform[3] ?? item.transform[0] ?? 10) || 10;
        sizes.push(sz);
        const entry = rows.get(y) ?? { texts: [], maxSize: sz };
        entry.texts.push(item.str.trim());
        if (sz > entry.maxSize) entry.maxSize = sz;
        rows.set(y, entry);
      }

      if (rows.size === 0) {
        onProgress?.(Math.round((p / scanLimit) * 100));
        continue;
      }

      sizes.sort((a, b) => a - b);
      const medianSz = sizes[Math.floor(sizes.length * 0.5)] || 10.5;
      const headingSz = medianSz * 1.24;

      const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
      const lines = sortedYs
        .map((y) => {
          const e = rows.get(y)!;
          return { text: cleanText(e.texts.join(" ")), size: e.maxSize };
        })
        .filter((l) => l.text.length >= 3);

      // 1) Heading -> Concept cards
      if (options.includeHeadings) {
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (line.size >= headingSz && line.text.length >= 5 && line.text.length <= 80 && !/^\d+$/.test(line.text)) {
            const bodyParts: string[] = [];
            for (let j = i + 1; j < Math.min(lines.length, i + 6); j++) {
              if (lines[j].size >= headingSz) break;
              bodyParts.push(lines[j].text);
              if (bodyParts.join(" ").length > 220) break;
            }
            const body = cleanText(bodyParts.join(" "));
            if (body.length >= 25) {
              pushCard(`What is / Explain: ${line.text}?`, body, p, "concept");
            }
          }
        }
      }

      // Join page into sentences for Definition, Q&A, and Cloze extraction
      const fullPageText = lines.map((l) => l.text).join("\n");
      const sentences = fullPageText
        .split(/(?<=[.!?])\s+|\n+/)
        .map(cleanText)
        .filter((s) => s.length >= 18 && s.length <= 360);

      // 2) Term: Definition / "X is defined as Y"
      if (options.includeDefinitions) {
        for (const s of sentences) {
          // Pattern A: "Term: definition..." or "Term — definition..."
          const colonMatch = s.match(/^([A-Za-z0-9][A-Za-z0-9\s/()&-]{2,48})\s*(?::|—|–|-)\s+(.{18,})$/);
          if (colonMatch) {
            const term = colonMatch[1].trim();
            const def = colonMatch[2].trim();
            if (!/^(?:page|figure|table|note|chapter|section|http)/i.test(term) && term.split(" ").length <= 7) {
              pushCard(term, def, p, "definition");
              continue;
            }
          }
          // Pattern B: "X is defined as / refers to / means Y"
          const defMatch = s.match(
            /^([A-Z][A-Za-z0-9\s-]{2,45})\s+(?:is defined as|refers to|means|is the process of|is a type of)\s+(.{18,})$/
          );
          if (defMatch) {
            pushCard(`Define: ${defMatch[1].trim()}`, s, p, "definition");
          }
        }
      }

      // 3) Direct Q&A pairs
      if (options.includeQa) {
        for (let i = 0; i < lines.length - 1; i++) {
          const cur = lines[i].text;
          if (cur.endsWith("?") && cur.length >= 12 && cur.length <= 150) {
            const ans = [lines[i + 1]?.text, lines[i + 2]?.text]
              .filter(Boolean)
              .join(" ");
            if (ans.length >= 15 && !ans.endsWith("?")) {
              pushCard(cur, ans, p, "qa");
            }
          }
        }
      }

      // 4) Optional Cloze / Fill-in-the-Blank cards
      if (options.includeCloze) {
        for (const s of sentences) {
          if (s.length < 45 || s.length > 180) continue;
          const capTerm = s.match(/\b([A-Z][a-z]{4,}(?:\s+[A-Z][a-z]{3,})?)\b/);
          if (capTerm && !s.startsWith(capTerm[1])) {
            const term = capTerm[1];
            const clozeFront = s.replace(term, "________");
            pushCard(`Fill in the blank: ${clozeFront}`, `${term} — (${s})`, p, "cloze");
          }
        }
      }

      onProgress?.(Math.round((p / scanLimit) * 100));
    }

    return {
      pageCount,
      cards,
      isLikelyScanned: totalSpans < scanLimit * 3,
    };
  } finally {
    await closePdfJsDocument(doc);
  }
}

export function buildAnkiTsv(cards: StudyCard[], deckTag = "mypdf-study"): string {
  const esc = (s: string) => s.replace(/\t/g, " ").replace(/\r?\n/g, "<br>");
  const header = "#separator:tab\n#html:true\n#tags column:3\n";
  const rows = cards.map((c) => `${esc(c.front)}\t${esc(c.back)}\t${deckTag} page-${c.page} ${c.type}`);
  return header + rows.join("\n");
}

export function buildQuizletText(cards: StudyCard[]): string {
  const esc = (s: string) => s.replace(/\t/g, " ").replace(/\r?\n/g, " ");
  return cards.map((c) => `${esc(c.front)}\t${esc(c.back)}`).join("\n");
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const safe = text.replace(/[^\x20-\x7E]/g, " ");
  const words = safe.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    } else {
      cur = (cur + " " + w).trim();
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

/**
 * Generates a clean printable A4 PDF of study flashcards (2 columns x 4 rows = 8 cards/page with cut guides).
 */
export async function buildPrintableFlashcardsPdf(
  cards: StudyCard[],
  deckTitle = "Study Flashcards"
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  const pageW = 595.28; // A4
  const pageH = 841.89;
  const marginX = 32;
  const marginTop = 52;
  const marginBottom = 32;
  const cols = 2;
  const rows = 4;
  const perPage = cols * rows;
  const cardW = (pageW - marginX * 2) / cols;
  const cardH = (pageH - marginTop - marginBottom) / rows;

  for (let start = 0; start < cards.length; start += perPage) {
    const page = doc.addPage([pageW, pageH]);
    const slice = cards.slice(start, start + perPage);

    page.drawText(`${deckTitle.replace(/[^\x20-\x7E]/g, " ").slice(0, 60)} — Cut-Out Study Cards`, {
      x: marginX,
      y: pageH - 32,
      size: 11,
      font: fontBold,
      color: rgb(0.2, 0.25, 0.35),
    });

    slice.forEach((card, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = marginX + col * cardW;
      const y = pageH - marginTop - (row + 1) * cardH;

      // Dashed cut border
      page.drawRectangle({
        x: x + 4,
        y: y + 4,
        width: cardW - 8,
        height: cardH - 8,
        borderColor: rgb(0.7, 0.74, 0.8),
        borderWidth: 0.8,
        borderDashArray: [4, 3],
        color: rgb(0.99, 0.99, 1),
      });

      // Question (Front) header band
      page.drawText(`Q (Pg ${card.page}):`, {
        x: x + 12,
        y: y + cardH - 20,
        size: 8.5,
        font: fontBold,
        color: rgb(0.45, 0.18, 0.78),
      });

      const frontLines = wrapLines(card.front, 38, 3);
      frontLines.forEach((ln, li) => {
        page.drawText(ln, {
          x: x + 12,
          y: y + cardH - 34 - li * 12,
          size: 9.5,
          font: fontBold,
          color: rgb(0.08, 0.1, 0.16),
        });
      });

      // Divider
      const divY = y + cardH - 76;
      page.drawLine({
        start: { x: x + 12, y: divY },
        end: { x: x + cardW - 12, y: divY },
        thickness: 0.5,
        color: rgb(0.86, 0.88, 0.92),
      });

      // Answer (Back)
      const backLines = wrapLines(card.back, 44, 6);
      backLines.forEach((ln, li) => {
        page.drawText(ln, {
          x: x + 12,
          y: divY - 14 - li * 11,
          size: 8.5,
          font: fontReg,
          color: rgb(0.22, 0.27, 0.34),
        });
      });
    });
  }

  return doc.save();
}
