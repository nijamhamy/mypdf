import JSZip from "jszip";
import { closePdfJsDocument, loadPdfJsDocument } from "@/lib/pdf-render";

export type ExtractionMode = "smart-table" | "bank-statement" | "raw-lines";
export type ColumnSensitivity = "tight" | "balanced" | "wide";

export interface TableExtractionOptions {
  mode: ExtractionMode;
  sensitivity: ColumnSensitivity;
  pageRange: string; // "" = all pages, or e.g. "1-3, 5"
  stripRepeatedHeaders: boolean;
  skipEmptyRows: boolean;
  numericCleanup: boolean;
}

export interface ExtractedPageTable {
  pageNumber: number;
  rows: string[][];
  colCount: number;
}

export interface FinancialSummary {
  dateRows: number;
  positiveSum: number;
  negativeSum: number;
  netSum: number;
  numericCells: number;
}

export interface PdfExtractionResult {
  totalPages: number;
  processedPages: number[];
  pages: ExtractedPageTable[];
  isLikelyScanned: boolean;
  summary: FinancialSummary;
}

interface PositionedSpan {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export function parsePageRange(rangeStr: string, totalPages: number): number[] {
  const trimmed = rangeStr.trim();
  if (!trimmed) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const set = new Set<number>();
  for (const part of trimmed.split(",")) {
    const seg = part.trim();
    if (!seg) continue;
    const match = seg.match(/^(\d+)\s*-\s*(\d+)$/);
    if (match) {
      const a = Math.max(1, Math.min(totalPages, Number(match[1])));
      const b = Math.max(1, Math.min(totalPages, Number(match[2])));
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      for (let p = lo; p <= hi; p++) set.add(p);
    } else if (/^\d+$/.test(seg)) {
      const p = Number(seg);
      if (p >= 1 && p <= totalPages) set.add(p);
    }
  }
  const sorted = Array.from(set).sort((a, b) => a - b);
  return sorted.length > 0 ? sorted : Array.from({ length: totalPages }, (_, i) => i + 1);
}

const DATE_RE =
  /^(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?(?:\s+\d{2,4})?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}(?:,?\s+\d{2,4})?)$/i;

export function parseNumericCell(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  // Don't parse dates or long IDs/account numbers as currency numbers
  if (DATE_RE.test(s)) return null;
  if (/^\d{9,}$/.test(s.replace(/\s+/g, ""))) return null;

  let negative = false;
  let cleaned = s;
  if (/^\(.*\)$/.test(cleaned)) {
    negative = true;
    cleaned = cleaned.slice(1, -1).trim();
  }
  if (/\b(?:DR|DB)\b$/i.test(cleaned)) {
    negative = true;
    cleaned = cleaned.replace(/\b(?:DR|DB)\b$/i, "").trim();
  } else if (/\bCR\b$/i.test(cleaned)) {
    cleaned = cleaned.replace(/\bCR\b$/i, "").trim();
  }

  // Strip common currency symbols and thousand separators
  cleaned = cleaned.replace(/^(?:USD|EUR|GBP|LKR|INR|AED|SAR|CAD|AUD|Rs\.?|[$€£¥₹])\s*/i, "");
  if (cleaned.startsWith("-")) {
    negative = true;
    cleaned = cleaned.slice(1).trim();
  } else if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1).trim();
  }

  if (!/^[\d,]+(?:\.\d+)?$/.test(cleaned) || !/\d/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned.replace(/,/g, ""));
  if (!Number.isFinite(num)) return null;
  return negative ? -Math.abs(num) : num;
}

function clusterRows(spans: PositionedSpan[], yTolerance = 3.6): PositionedSpan[][] {
  if (spans.length === 0) return [];
  const sorted = [...spans].sort((a, b) => {
    if (Math.abs(b.y - a.y) > yTolerance) return b.y - a.y;
    return a.x - b.x;
  });

  const rows: PositionedSpan[][] = [];
  for (const span of sorted) {
    const lastRow = rows[rows.length - 1];
    if (!lastRow) {
      rows.push([span]);
      continue;
    }
    const avgY = lastRow.reduce((acc, s) => acc + s.y, 0) / lastRow.length;
    if (Math.abs(span.y - avgY) <= yTolerance) {
      lastRow.push(span);
    } else {
      rows.push([span]);
    }
  }

  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
  }
  return rows;
}

function mergeRowIntoCells(
  row: PositionedSpan[],
  gapMultiplier: number
): Array<{ x: number; text: string }> {
  if (row.length === 0) return [];
  const cells: Array<{ x: number; endX: number; text: string; h: number }> = [];

  for (const span of row) {
    const text = span.str.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const prev = cells[cells.length - 1];
    const threshold = Math.max(8, (prev?.h || span.height || 10) * gapMultiplier);
    if (prev && span.x - prev.endX <= threshold) {
      const needsSpace = span.x - prev.endX > 1.2 && !prev.text.endsWith("-") && !text.startsWith(",");
      prev.text = needsSpace ? `${prev.text} ${text}` : `${prev.text}${text}`;
      prev.endX = Math.max(prev.endX, span.x + span.width);
    } else {
      cells.push({
        x: span.x,
        endX: span.x + span.width,
        text,
        h: span.height || 10,
      });
    }
  }

  return cells.map((c) => ({ x: c.x, text: c.text.trim() }));
}

function alignCellsToColumns(
  pageRows: Array<Array<{ x: number; text: string }>>,
  snapTolerance: number
): string[][] {
  if (pageRows.length === 0) return [];

  // Collect X anchor candidates from multi-column rows (prefer tabular rows with >=2 cells)
  const multiRows = pageRows.filter((r) => r.length >= 2);
  const sourceRows = multiRows.length >= 2 ? multiRows : pageRows;

  const xs: number[] = [];
  for (const r of sourceRows) {
    for (const c of r) xs.push(c.x);
  }
  xs.sort((a, b) => a - b);

  // Cluster X positions into column anchors
  const anchors: number[] = [];
  for (const x of xs) {
    const last = anchors[anchors.length - 1];
    if (last === undefined || x - last > snapTolerance) {
      anchors.push(x);
    }
  }

  if (anchors.length === 0) return pageRows.map((r) => r.map((c) => c.text));

  // Map each row's cells onto nearest anchor column
  const aligned: string[][] = [];
  for (const row of pageRows) {
    const out = new Array<string>(anchors.length).fill("");
    for (const cell of row) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < anchors.length; i++) {
        const d = Math.abs(cell.x - anchors[i]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      out[bestIdx] = out[bestIdx] ? `${out[bestIdx]} ${cell.text}` : cell.text;
    }
    aligned.push(out);
  }

  // Drop columns that are completely empty
  const nonEmptyColIndices: number[] = [];
  for (let c = 0; c < anchors.length; c++) {
    if (aligned.some((r) => r[c].trim().length > 0)) nonEmptyColIndices.push(c);
  }

  return aligned.map((r) => nonEmptyColIndices.map((c) => r[c]));
}

function normalizeBankStatementRows(rows: string[][]): string[][] {
  if (rows.length <= 1) return rows;
  const result: string[][] = [];
  for (const row of rows) {
    const nonEmpty = row.filter((c) => c.trim().length > 0);
    if (nonEmpty.length === 0) continue;
    const firstCell = (row[0] || "").trim();
    const hasNumbers = row.some((c) => parseNumericCell(c) !== null);
    const prev = result[result.length - 1];

    // If this row looks like a wrapped description continuation (no date in col 0, no numbers, 1-2 text cells)
    if (prev && !DATE_RE.test(firstCell) && !hasNumbers && nonEmpty.length <= 2) {
      // Find first non-empty text column in prev after col 0 (description column)
      const descIdx = row.findIndex((c) => c.trim().length > 0);
      if (descIdx >= 0 && descIdx < prev.length) {
        prev[descIdx] = prev[descIdx]
          ? `${prev[descIdx]} ${row[descIdx].trim()}`
          : row[descIdx].trim();
        continue;
      }
    }
    result.push([...row]);
  }
  return result;
}

export function computeFinancialSummary(pages: ExtractedPageTable[]): FinancialSummary {
  let dateRows = 0;
  let positiveSum = 0;
  let negativeSum = 0;
  let numericCells = 0;

  for (const page of pages) {
    for (const row of page.rows) {
      if (row.some((c) => DATE_RE.test(c.trim()))) dateRows++;
      for (const cell of row) {
        const val = parseNumericCell(cell);
        if (val !== null) {
          numericCells++;
          if (val >= 0) positiveSum += val;
          else negativeSum += val;
        }
      }
    }
  }

  return {
    dateRows,
    positiveSum,
    negativeSum,
    netSum: positiveSum + negativeSum,
    numericCells,
  };
}

export async function extractTablesFromPdf(
  fileBuffer: ArrayBuffer,
  options: TableExtractionOptions,
  onProgress?: (pct: number) => void
): Promise<PdfExtractionResult> {
  const doc = await loadPdfJsDocument(fileBuffer);
  try {
    const totalPages = doc.numPages;
    const targetPages = parsePageRange(options.pageRange, totalPages);
    const gapMultiplier =
      options.sensitivity === "tight" ? 0.9 : options.sensitivity === "wide" ? 2.1 : 1.35;
    const snapTolerance =
      options.sensitivity === "tight" ? 14 : options.sensitivity === "wide" ? 36 : 24;

    const rawPages: ExtractedPageTable[] = [];
    let totalTextItems = 0;

    for (let idx = 0; idx < targetPages.length; idx++) {
      const pageNum = targetPages[idx];
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();

      const spans: PositionedSpan[] = [];
      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const tx = item.transform;
        const x = tx[4] ?? 0;
        const y = tx[5] ?? 0;
        const h = Math.abs(tx[3] ?? tx[0] ?? 10) || 10;
        const w = item.width || item.str.length * (h * 0.5);
        spans.push({ str: item.str, x, y, width: w, height: h });
      }
      totalTextItems += spans.length;

      const clusteredRows = clusterRows(spans, 3.6);
      const mergedRows = clusteredRows
        .map((r) => mergeRowIntoCells(r, gapMultiplier))
        .filter((r) => r.length > 0);

      let matrix: string[][];
      if (options.mode === "raw-lines") {
        const maxCols = mergedRows.reduce((m, r) => Math.max(m, r.length), 1);
        matrix = mergedRows.map((r) => {
          const cells = r.map((c) => c.text);
          while (cells.length < maxCols) cells.push("");
          return cells;
        });
      } else {
        matrix = alignCellsToColumns(mergedRows, snapTolerance);
        if (options.mode === "bank-statement") {
          matrix = normalizeBankStatementRows(matrix);
        }
      }

      if (options.skipEmptyRows) {
        matrix = matrix.filter((r) => r.some((c) => c.trim().length > 0));
      }

      const colCount = matrix.reduce((m, r) => Math.max(m, r.length), 0);
      rawPages.push({ pageNumber: pageNum, rows: matrix, colCount });
      onProgress?.(Math.round(((idx + 1) / targetPages.length) * 100));
    }

    // Optional repeated header/footer stripper for multi-page statements
    let finalPages = rawPages;
    if (options.stripRepeatedHeaders && rawPages.length >= 2) {
      const signatureCounts = new Map<string, number>();
      for (const p of rawPages) {
        const edgeRows = [p.rows[0], p.rows[1], p.rows[p.rows.length - 1]].filter(Boolean);
        const pageSeen = new Set<string>();
        for (const r of edgeRows) {
          const sig = r.join("|").replace(/\d+/g, "#").trim();
          if (sig.length > 4 && !pageSeen.has(sig)) {
            pageSeen.add(sig);
            signatureCounts.set(sig, (signatureCounts.get(sig) ?? 0) + 1);
          }
        }
      }
      const repeated = new Set<string>();
      for (const [sig, count] of signatureCounts.entries()) {
        if (count >= Math.max(2, Math.floor(rawPages.length * 0.6))) {
          repeated.add(sig);
        }
      }
      if (repeated.size > 0) {
        finalPages = rawPages.map((p, pageIdx) => {
          if (pageIdx === 0) return p; // keep header on page 1
          const filtered = p.rows.filter((r) => {
            const sig = r.join("|").replace(/\d+/g, "#").trim();
            return !repeated.has(sig);
          });
          return { ...p, rows: filtered };
        });
      }
    }

    return {
      totalPages,
      processedPages: targetPages,
      pages: finalPages,
      isLikelyScanned: totalTextItems < targetPages.length * 3,
      summary: computeFinancialSummary(finalPages),
    };
  } finally {
    await closePdfJsDocument(doc);
  }
}

export function combinePages(pages: ExtractedPageTable[]): string[][] {
  const maxCols = pages.reduce((m, p) => Math.max(m, p.colCount), 1);
  const out: string[][] = [];
  for (const p of pages) {
    for (const row of p.rows) {
      const padded = [...row];
      while (padded.length < maxCols) padded.push("");
      out.push(padded);
    }
  }
  return out;
}

/* ---------------- EXPORT ENCODERS (XLSX, CSV, TSV, JSON) ---------------- */

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    // Strip illegal XML 1.0 control chars
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

function colIndexToLetter(col: number): string {
  let letter = "";
  let n = col + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

function buildWorksheetXml(rows: string[][], numericCleanup: boolean): string {
  const colWidths: number[] = [];
  for (const r of rows) {
    r.forEach((cell, idx) => {
      colWidths[idx] = Math.min(48, Math.max(colWidths[idx] ?? 10, (cell?.length ?? 0) + 3));
    });
  }

  const colsXml =
    colWidths.length > 0
      ? `<cols>${colWidths
          .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
          .join("")}</cols>`
      : "";

  const rowsXml = rows
    .map((row, rIdx) => {
      const excelRow = rIdx + 1;
      const isHeader = rIdx === 0;
      const cellsXml = row
        .map((rawVal, cIdx) => {
          const ref = `${colIndexToLetter(cIdx)}${excelRow}`;
          const text = (rawVal ?? "").trim();
          if (!text) return "";
          const numVal = !isHeader && numericCleanup ? parseNumericCell(text) : null;
          if (numVal !== null) {
            return `<c r="${ref}" t="n"><v>${numVal}</v></c>`;
          }
          const styleAttr = isHeader ? ' s="1"' : "";
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${escapeXml(text)}</t></is></c>`;
        })
        .join("");
      return `<row r="${excelRow}">${cellsXml}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
}

export async function buildXlsxBlob(
  sheets: Array<{ name: string; rows: string[][] }>,
  numericCleanup = true
): Promise<Blob> {
  const zip = new JSZip();
  const safeSheets = sheets.map((s, idx) => ({
    name: escapeXml(s.name.replace(/[\\/?*[\]:]/g, "").slice(0, 31) || `Sheet${idx + 1}`),
    rows: s.rows,
  }));

  const sheetOverrides = safeSheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join("");

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheetOverrides}
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  const sheetsXml = safeSheets
    .map((s, i) => `<sheet name="${s.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join("");

  zip.file(
    "xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheetsXml}</sheets>
</workbook>`
  );

  const relsXml = safeSheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join("");

  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${relsXml}
  <Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  zip.file(
    "xl/styles.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF166534"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`
  );

  safeSheets.forEach((s, i) => {
    zip.file(`xl/worksheets/sheet${i + 1}.xml`, buildWorksheetXml(s.rows, numericCleanup));
  });

  const buffer = await zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE" });
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function buildCsvString(rows: string[][], delimiter = ","): string {
  const esc = (v: string) => {
    const s = (v ?? "").replace(/\r?\n/g, " ");
    if (s.includes(delimiter) || s.includes('"')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return rows.map((r) => r.map(esc).join(delimiter)).join("\r\n");
}

export function buildJsonString(rows: string[][]): string {
  if (rows.length === 0) return "[]";
  const headers = rows[0].map((h, i) => h.trim() || `Column_${i + 1}`);
  const data = rows.slice(1).map((r) => {
    const obj: Record<string, string | number> = {};
    headers.forEach((h, i) => {
      const raw = (r[i] ?? "").trim();
      const num = parseNumericCell(raw);
      obj[h] = num !== null ? num : raw;
    });
    return obj;
  });
  return JSON.stringify(data, null, 2);
}
