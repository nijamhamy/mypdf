import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRef,
  PDFString,
  StandardFonts,
  rgb,
} from "pdf-lib";
import { closePdfJsDocument, loadPdfJsDocument } from "@/lib/pdf-render";

export interface BookmarkNode {
  id: string;
  title: string;
  page: number; // 1-based page number
  level: 0 | 1 | 2; // 0 = Chapter, 1 = Section, 2 = Sub-section
}

export function bmUid(): string {
  return `bm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function decodePdfText(obj: unknown): string {
  if (obj instanceof PDFString) return obj.decodeText();
  if (obj instanceof PDFHexString) return obj.decodeText();
  return "";
}

/**
 * Reads existing /Outlines bookmark tree from a PDF buffer into a flat leveled list.
 */
export async function readPdfBookmarks(buffer: ArrayBuffer): Promise<{
  pageCount: number;
  bookmarks: BookmarkNode[];
}> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();
  const pageCount = pages.length;

  // Map page PDFRef string -> 1-based page index
  const pageRefToNum = new Map<string, number>();
  pages.forEach((p, idx) => {
    pageRefToNum.set(p.ref.toString(), idx + 1);
  });

  const resolveDestPage = (item: PDFDict): number => {
    // 1) Direct /Dest array [pageRef /XYZ ...]
    const dest = item.lookup(PDFName.of("Dest"));
    if (dest instanceof PDFArray && dest.size() > 0) {
      const first = dest.get(0);
      if (first instanceof PDFRef) {
        const p = pageRefToNum.get(first.toString());
        if (p) return p;
      } else if (first instanceof PDFNumber) {
        return Math.max(1, Math.min(pageCount, first.asNumber() + 1));
      }
    }
    // 2) Action /A -> /S /GoTo -> /D [pageRef ...]
    const action = item.lookup(PDFName.of("A"));
    if (action instanceof PDFDict) {
      const d = action.lookup(PDFName.of("D"));
      if (d instanceof PDFArray && d.size() > 0) {
        const first = d.get(0);
        if (first instanceof PDFRef) {
          const p = pageRefToNum.get(first.toString());
          if (p) return p;
        }
      }
    }
    return 1;
  };

  const bookmarks: BookmarkNode[] = [];
  const visited = new Set<string>();

  const walkSiblingChain = (firstRef: unknown, level: number) => {
    let currRef = firstRef;
    let safety = 0;
    while (currRef instanceof PDFRef && safety < 500) {
      safety++;
      const key = currRef.toString();
      if (visited.has(key)) break;
      visited.add(key);

      const dict = doc.context.lookup(currRef);
      if (!(dict instanceof PDFDict)) break;

      const title = decodePdfText(dict.lookup(PDFName.of("Title"))).trim();
      if (title) {
        bookmarks.push({
          id: bmUid(),
          title,
          page: resolveDestPage(dict),
          level: Math.min(2, Math.max(0, level)) as 0 | 1 | 2,
        });
      }

      const childFirst = dict.get(PDFName.of("First"));
      if (childFirst instanceof PDFRef) {
        walkSiblingChain(childFirst, level + 1);
      }
      currRef = dict.get(PDFName.of("Next"));
    }
  };

  const outlines = doc.catalog.lookup(PDFName.of("Outlines"));
  if (outlines instanceof PDFDict) {
    const first = outlines.get(PDFName.of("First"));
    if (first instanceof PDFRef) {
      walkSiblingChain(first, 0);
    }
  }

  return { pageCount, bookmarks };
}

/**
 * Scans PDF pages using pdfjs-dist font-size analysis + heading patterns to auto-generate bookmarks.
 */
export async function autoDetectHeadings(
  buffer: ArrayBuffer,
  onProgress?: (pct: number) => void
): Promise<BookmarkNode[]> {
  const doc = await loadPdfJsDocument(buffer);
  try {
    const total = Math.min(doc.numPages, 150);
    const fontSizes: number[] = [];
    const pageLines: Array<{ page: number; text: string; size: number }> = [];

    for (let p = 1; p <= total; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();

      // Group text items by Y coordinate into lines
      const rows = new Map<number, { texts: string[]; maxSize: number }>();
      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const y = Math.round((item.transform[5] ?? 0) / 3) * 3;
        const size = Math.abs(item.transform[3] ?? item.transform[0] ?? 10) || 10;
        fontSizes.push(size);
        const entry = rows.get(y) ?? { texts: [], maxSize: size };
        entry.texts.push(item.str.trim());
        if (size > entry.maxSize) entry.maxSize = size;
        rows.set(y, entry);
      }

      const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
      for (const y of sortedYs) {
        const entry = rows.get(y)!;
        const text = entry.texts.join(" ").replace(/\s+/g, " ").trim();
        if (text.length >= 3 && text.length <= 95) {
          pageLines.push({ page: p, text, size: entry.maxSize });
        }
      }
      onProgress?.(Math.round((p / total) * 100));
    }

    if (fontSizes.length === 0) return [];
    fontSizes.sort((a, b) => a - b);
    const medianFont = fontSizes[Math.floor(fontSizes.length * 0.5)] || 11;
    const h1Threshold = medianFont * 1.32;
    const h2Threshold = medianFont * 1.15;

    const chapterRe =
      /^(?:chapter|section|part|unit|module|appendix)\s+[\dIVXLC]+|^\d+(?:\.\d+){0,2}\s+[A-Z]/i;

    const detected: BookmarkNode[] = [];
    const seen = new Set<string>();

    for (const line of pageLines) {
      // Ignore pure numbers or repeated tiny lines
      if (/^\d+$/.test(line.text)) continue;
      const isBig = line.size >= h1Threshold;
      const isMed = line.size >= h2Threshold;
      const isPattern = chapterRe.test(line.text);

      if (!isBig && !isPattern && !(isMed && line.text.length <= 60)) continue;

      const sig = `${line.page}:${line.text.toLowerCase()}`;
      if (seen.has(sig)) continue;
      seen.add(sig);

      let level: 0 | 1 | 2 = 0;
      if (!isBig) {
        if (/^\d+\.\d+\.\d+/.test(line.text)) level = 2;
        else if (/^\d+\.\d+/.test(line.text) || !isPattern) level = 1;
      }

      detected.push({
        id: bmUid(),
        title: line.text,
        page: line.page,
        level,
      });
      if (detected.length >= 120) break;
    }

    return detected;
  } finally {
    await closePdfJsDocument(doc);
  }
}

interface TreeNode {
  title: string;
  page: number;
  children: TreeNode[];
}

function buildHierarchy(flat: BookmarkNode[]): TreeNode[] {
  const roots: TreeNode[] = [];
  let lastL0: TreeNode | null = null;
  let lastL1: TreeNode | null = null;

  for (const b of flat) {
    const node: TreeNode = { title: b.title.trim() || "Untitled", page: b.page, children: [] };
    if (b.level === 0 || !lastL0) {
      roots.push(node);
      lastL0 = node;
      lastL1 = null;
    } else if (b.level === 1 || !lastL1) {
      lastL0.children.push(node);
      lastL1 = node;
    } else {
      lastL1.children.push(node);
    }
  }
  return roots;
}

/**
 * Writes a standards-compliant PDF /Outlines tree + optional clickable Table of Contents page at Page 1.
 */
export async function savePdfWithBookmarks(
  buffer: ArrayBuffer,
  bookmarks: BookmarkNode[],
  options: { insertTocPage: boolean; tocTitle: string }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });

  // Optional: Insert a styled, clickable Table of Contents page(s) at the front
  let pageShift = 0;
  if (options.insertTocPage && bookmarks.length > 0) {
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await doc.embedFont(StandardFonts.Helvetica);

    const rowsPerPage = 32;
    const tocPageCount = Math.ceil(bookmarks.length / rowsPerPage);
    pageShift = tocPageCount;

    const baseWidth = doc.getPage(0)?.getWidth() ?? 595.28;
    const baseHeight = doc.getPage(0)?.getHeight() ?? 841.89;

    const tocPages = [];
    for (let i = 0; i < tocPageCount; i++) {
      tocPages.push(doc.insertPage(i, [baseWidth, baseHeight]));
    }

    const allPages = doc.getPages();
    const marginX = 52;
    const contentW = baseWidth - marginX * 2;

    for (let pIdx = 0; pIdx < tocPageCount; pIdx++) {
      const tocPage = tocPages[pIdx];
      let cursorY = baseHeight - 64;

      if (pIdx === 0) {
        tocPage.drawText(options.tocTitle.trim() || "Table of Contents", {
          x: marginX,
          y: cursorY,
          size: 20,
          font: fontBold,
          color: rgb(0.09, 0.13, 0.22),
        });
        cursorY -= 14;
        tocPage.drawLine({
          start: { x: marginX, y: cursorY },
          end: { x: baseWidth - marginX, y: cursorY },
          thickness: 1.5,
          color: rgb(0.15, 0.39, 0.92),
        });
        cursorY -= 26;
      }

      const slice = bookmarks.slice(pIdx * rowsPerPage, (pIdx + 1) * rowsPerPage);
      const linkAnnots: PDFRef[] = [];

      for (const bm of slice) {
        const targetPageNum = Math.max(1, Math.min(allPages.length, bm.page + pageShift));
        const indent = bm.level * 18;
        const font = bm.level === 0 ? fontBold : fontReg;
        const size = bm.level === 0 ? 11.5 : 10.5;
        const safeTitle = bm.title.replace(/[^\x20-\x7E]/g, " ").slice(0, 72);
        const pageStr = String(targetPageNum);

        tocPage.drawText(safeTitle, {
          x: marginX + indent,
          y: cursorY,
          size,
          font,
          color: bm.level === 0 ? rgb(0.07, 0.09, 0.15) : rgb(0.25, 0.3, 0.38),
        });

        const pageStrW = font.widthOfTextAtSize(pageStr, size);
        tocPage.drawText(pageStr, {
          x: baseWidth - marginX - pageStrW,
          y: cursorY,
          size,
          font,
          color: rgb(0.15, 0.39, 0.92),
        });

        // Subtle dotted rule
        const titleW = font.widthOfTextAtSize(safeTitle, size);
        const dotStart = marginX + indent + titleW + 8;
        const dotEnd = baseWidth - marginX - pageStrW - 8;
        if (dotEnd > dotStart + 12) {
          tocPage.drawLine({
            start: { x: dotStart, y: cursorY + 3 },
            end: { x: dotEnd, y: cursorY + 3 },
            thickness: 0.5,
            dashArray: [2, 3],
            color: rgb(0.75, 0.78, 0.84),
          });
        }

        // Clickable /Link annotation jumping to targetPageNum
        const targetPageRef = allPages[targetPageNum - 1].ref;
        const linkDict = doc.context.obj({
          Type: "Annot",
          Subtype: "Link",
          Rect: [marginX, cursorY - 4, marginX + contentW, cursorY + size + 3],
          Border: [0, 0, 0],
          Dest: [targetPageRef, PDFName.of("Fit")],
        });
        linkAnnots.push(doc.context.register(linkDict));

        cursorY -= 21;
      }

      if (linkAnnots.length > 0) {
        tocPage.node.set(PDFName.of("Annots"), doc.context.obj(linkAnnots));
      }
    }
  }

  // Write PDF /Outlines tree
  const allPages = doc.getPages();
  const totalPages = allPages.length;

  if (bookmarks.length === 0) {
    doc.catalog.delete(PDFName.of("Outlines"));
  } else {
    const roots = buildHierarchy(bookmarks);
    const outlinesRef = doc.context.nextRef();

    const registerLevel = (
      nodes: TreeNode[],
      parentRef: PDFRef
    ): { firstRef: PDFRef; lastRef: PDFRef; totalCount: number } => {
      const refs = nodes.map(() => doc.context.nextRef());
      let totalCount = 0;

      nodes.forEach((node, i) => {
        const selfRef = refs[i];
        const targetIdx = Math.max(0, Math.min(totalPages - 1, node.page - 1 + pageShift));
        const targetPageRef = allPages[targetIdx].ref;

        const itemDict = doc.context.obj({
          Title: PDFHexString.fromText(node.title),
          Parent: parentRef,
          Dest: [targetPageRef, PDFName.of("Fit")],
        });

        if (i > 0) itemDict.set(PDFName.of("Prev"), refs[i - 1]);
        if (i < refs.length - 1) itemDict.set(PDFName.of("Next"), refs[i + 1]);

        let subCount = 0;
        if (node.children.length > 0) {
          const childInfo = registerLevel(node.children, selfRef);
          itemDict.set(PDFName.of("First"), childInfo.firstRef);
          itemDict.set(PDFName.of("Last"), childInfo.lastRef);
          itemDict.set(PDFName.of("Count"), PDFNumber.of(childInfo.totalCount));
          subCount = childInfo.totalCount;
        }

        doc.context.assign(selfRef, itemDict);
        totalCount += 1 + subCount;
      });

      return { firstRef: refs[0], lastRef: refs[refs.length - 1], totalCount };
    };

    const topInfo = registerLevel(roots, outlinesRef);
    doc.context.assign(
      outlinesRef,
      doc.context.obj({
        Type: "Outlines",
        First: topInfo.firstRef,
        Last: topInfo.lastRef,
        Count: topInfo.totalCount,
      })
    );
    doc.catalog.set(PDFName.of("Outlines"), outlinesRef);
    doc.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
  }

  return doc.save({ useObjectStreams: true });
}

export function parseBulkOutlineText(text: string, maxPage: number): BookmarkNode[] {
  const out: BookmarkNode[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    if (!rawLine.trim()) continue;
    const leadingSpaces = rawLine.match(/^(\s*)/)?.[1].length ?? 0;
    const level: 0 | 1 | 2 = leadingSpaces >= 4 ? 2 : leadingSpaces >= 2 ? 1 : 0;
    const parts = rawLine.trim().split("|");
    const title = (parts[0] ?? "").trim();
    const pageNum = Math.max(1, Math.min(maxPage, Number.parseInt((parts[1] ?? "1").trim(), 10) || 1));
    if (title) {
      out.push({ id: bmUid(), title, page: pageNum, level });
    }
  }
  return out;
}
