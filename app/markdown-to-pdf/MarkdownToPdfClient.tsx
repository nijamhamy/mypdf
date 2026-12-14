"use client";

import { useMemo, useRef, useState } from "react";
import { Copy, Download, FileCode2, FileText, Printer, ShieldCheck, Sparkles, Upload } from "lucide-react";

type ThemeId = "modern" | "academic" | "developer" | "executive" | "minimal";

const THEMES: Record<ThemeId, { label: string; css: string }> = {
    modern: {
        label: "Clean Modern",
        css: `body{font-family:Inter,system-ui,-apple-system,sans-serif;color:#1e293b;line-height:1.7}
h1{font-size:2rem;font-weight:800;color:#0f172a;border-bottom:2px solid #e2e8f0;padding-bottom:.4rem;margin:0 0 1rem}
h2{font-size:1.35rem;font-weight:700;color:#0f172a;margin:1.6rem 0 .6rem}
h3{font-size:1.1rem;font-weight:700;color:#334155;margin:1.2rem 0 .4rem}
code{background:#f1f5f9;color:#be123c;padding:.12rem .35rem;border-radius:4px;font-size:.88em}
pre{background:#0f172a;color:#e2e8f0;padding:1rem;border-radius:10px;overflow-x:auto;font-size:.86em}
pre code{background:none;color:inherit;padding:0}
blockquote{border-left:4px solid #dc2626;background:#fef2f2;padding:.6rem 1rem;margin:1rem 0;border-radius:0 8px 8px 0;color:#475569}
table{width:100%;border-collapse:collapse;margin:1rem 0;font-size:.92em}
th,td{border:1px solid #cbd5e1;padding:.5rem .7rem;text-align:left}
th{background:#f8fafc;font-weight:700}`,
    },
    academic: {
        label: "Academic Serif",
        css: `body{font-family:Georgia,"Times New Roman",serif;color:#111827;line-height:1.8}
h1{font-size:1.95rem;text-align:center;margin:0 0 1.2rem;color:#111827}
h2{font-size:1.3rem;border-bottom:1px solid #9ca3af;padding-bottom:.25rem;margin:1.6rem 0 .6rem}
h3{font-size:1.1rem;font-style:italic;margin:1.2rem 0 .4rem}
code{font-family:Consolas,monospace;background:#f3f4f6;padding:.1rem .3rem;border-radius:3px;font-size:.88em}
pre{background:#f9fafb;border:1px solid #d1d5db;padding:.9rem;border-radius:6px;overflow-x:auto;font-size:.86em}
blockquote{border-left:3px solid #4b5563;padding-left:1rem;font-style:italic;color:#374151;margin:1rem 0}
table{width:100%;border-collapse:collapse;margin:1rem 0;font-size:.92em}
th,td{border:1px solid #6b7280;padding:.45rem .65rem;text-align:left}
th{background:#f3f4f6}`,
    },
    developer: {
        label: "Developer Tech",
        css: `body{font-family:ui-sans-serif,system-ui,sans-serif;color:#18181b;line-height:1.65}
h1{font-size:1.85rem;font-weight:800;color:#1d4ed8;margin:0 0 1rem}
h2{font-size:1.3rem;font-weight:700;color:#1e3a8a;border-left:4px solid #2563eb;padding-left:.6rem;margin:1.5rem 0 .6rem}
h3{font-size:1.05rem;font-weight:700;margin:1.1rem 0 .4rem}
code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;background:#eff6ff;color:#1d4ed8;padding:.12rem .35rem;border-radius:4px;font-size:.87em}
pre{background:#18181b;color:#f4f4f5;padding:1rem;border-radius:8px;overflow-x:auto;font-size:.85em;border-left:4px solid #3b82f6}
pre code{background:none;color:inherit;padding:0}
blockquote{border-left:4px solid #3b82f6;background:#eff6ff;padding:.6rem 1rem;margin:1rem 0;color:#1e3a8a}
table{width:100%;border-collapse:collapse;margin:1rem 0;font-size:.9em}
th,td{border:1px solid #dbeafe;padding:.5rem .7rem;text-align:left}
th{background:#eff6ff;color:#1e3a8a;font-weight:700}`,
    },
    executive: {
        label: "Executive Report",
        css: `body{font-family:system-ui,-apple-system,sans-serif;color:#1f2937;line-height:1.7}
h1{font-size:2.1rem;font-weight:800;color:#7f1d1d;border-bottom:3px solid #991b1b;padding-bottom:.5rem;margin:0 0 1.2rem}
h2{font-size:1.3rem;font-weight:700;color:#991b1b;text-transform:uppercase;letter-spacing:.03em;margin:1.6rem 0 .6rem}
h3{font-size:1.08rem;font-weight:700;color:#111827;margin:1.1rem 0 .4rem}
code{background:#f3f4f6;padding:.1rem .3rem;border-radius:3px}
pre{background:#111827;color:#f9fafb;padding:1rem;border-radius:8px;overflow-x:auto}
blockquote{border-left:4px solid #991b1b;background:#fff7ed;padding:.7rem 1rem;margin:1rem 0}
table{width:100%;border-collapse:collapse;margin:1rem 0}
th,td{border-bottom:1px solid #d1d5db;padding:.55rem .7rem;text-align:left}
th{background:#7f1d1d;color:#ffffff}`,
    },
    minimal: {
        label: "Minimal",
        css: `body{font-family:system-ui,sans-serif;color:#222;line-height:1.75}
h1{font-size:1.8rem;font-weight:700;margin:0 0 1rem}
h2{font-size:1.25rem;font-weight:700;margin:1.4rem 0 .5rem}
code{background:#f4f4f5;padding:.1rem .3rem;border-radius:3px}
pre{background:#f4f4f5;padding:.9rem;border-radius:6px;overflow-x:auto}
blockquote{border-left:2px solid #a1a1aa;padding-left:1rem;color:#52525b}
table{width:100%;border-collapse:collapse;margin:1rem 0}
th,td{border:1px solid #e4e4e7;padding:.45rem .65rem;text-align:left}`,
    },
};

const SAMPLES = {
    spec: `# API Integration & Release Notes

> Prepared with **mypdf.site** Markdown to PDF — 100% browser-based with zero file uploads.

## 1. Overview
This release introduces **client-side PDF utilities** and an advanced **JSON Developer Workbench** designed for fast, private document workflows.

### Key Highlights
- [x] Zero server file uploads (100% browser processing)
- [x] Export clean vector PDFs with selectable text
- [x] Full GitHub-flavored Markdown tables and code blocks

## 2. Performance Benchmarks

| Operation | File Size | Processing Time | Privacy |
| --- | --- | --- | --- |
| Merge 5 PDFs | 12 MB | 0.4s | Local Only |
| Dark Mode Convert | 25 Pages | 2.1s | Local Only |
| JSON Format & Diff | 1.8 MB | 0.08s | Local Only |

## 3. Example Code Snippet

\`\`\`ts
export function greet(name: string): string {
  return \`Hello, \${name}! Welcome to MyPDF.site\`;
}
\`\`\`

---
*Generated directly in your browser. Use **Print / Save as PDF** for crisp vector output.*`,
    notes: `# Lecture Notes — Operating Systems

## Process Scheduling Algorithms
1. **First-Come, First-Served (FCFS):** Simple queue, can suffer from the convoy effect.
2. **Shortest Job Next (SJN):** Optimal average waiting time, requires knowing burst length.
3. **Round Robin (RR):** Time-sliced preemption ideal for interactive systems.

> **Exam Tip:** Always check whether the question specifies *preemptive* or *non-preemptive* scheduling.

## Quick Comparison

| Algorithm | Preemptive | Starvation Risk |
| --- | --- | --- |
| FCFS | No | None |
| SJF | Optional | Possible |
| Round Robin | Yes | None |`,
} as const;

function escapeHtml(raw: string): string {
    return raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inlineMd(text: string): string {
    return escapeHtml(text)
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/__([^_]+)__/g, "<strong>$1</strong>")
        .replace(/~~([^~]+)~~/g, "<del>$1</del>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

/** Pure TypeScript GitHub-flavored Markdown -> clean HTML renderer. */
function markdownToHtml(md: string): string {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    const out: string[] = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];

        // Fenced code block
        if (line.trimStart().startsWith("```")) {
            const codeLines: string[] = [];
            i += 1;
            while (i < lines.length && !lines[i].trimStart().startsWith("```")) {
                codeLines.push(lines[i]);
                i += 1;
            }
            out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
            i += 1;
            continue;
        }

        // Blank line
        if (!line.trim()) {
            i += 1;
            continue;
        }

        // Horizontal rule
        if (/^(\s*[-*_]\s*){3,}$/.test(line)) {
            out.push("<hr />");
            i += 1;
            continue;
        }

        // Headings
        const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
        if (hMatch) {
            const lvl = hMatch[1].length;
            out.push(`<h${lvl}>${inlineMd(hMatch[2].trim())}</h${lvl}>`);
            i += 1;
            continue;
        }

        // Blockquote
        if (line.trimStart().startsWith(">")) {
            const qLines: string[] = [];
            while (i < lines.length && lines[i].trimStart().startsWith(">")) {
                qLines.push(lines[i].replace(/^\s*>\s?/, ""));
                i += 1;
            }
            out.push(`<blockquote>${qLines.map(inlineMd).join("<br />")}</blockquote>`);
            continue;
        }

        // GFM Table
        if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]+\s*$/.test(lines[i + 1])) {
            const splitRow = (r: string) =>
                r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
            const headers = splitRow(line);
            i += 2;
            const rows: string[][] = [];
            while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
                rows.push(splitRow(lines[i]));
                i += 1;
            }
            const thead = `<thead><tr>${headers.map((h) => `<th>${inlineMd(h)}</th>`).join("")}</tr></thead>`;
            const tbody = `<tbody>${rows.map((r) => `<tr>${headers.map((_, idx) => `<td>${inlineMd(r[idx] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody>`;
            out.push(`<table>${thead}${tbody}</table>`);
            continue;
        }

        // Unordered / Checklist
        if (/^\s*[-*+]\s+/.test(line)) {
            const items: string[] = [];
            while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
                const raw = lines[i].replace(/^\s*[-*+]\s+/, "");
                if (/^\[[xX]\]\s+/.test(raw)) {
                    items.push(`<li style="list-style:none">☑ ${inlineMd(raw.slice(4))}</li>`);
                } else if (/^\[\s\]\s+/.test(raw)) {
                    items.push(`<li style="list-style:none">☐ ${inlineMd(raw.slice(4))}</li>`);
                } else {
                    items.push(`<li>${inlineMd(raw)}</li>`);
                }
                i += 1;
            }
            out.push(`<ul style="padding-left:1.3rem;margin:.6rem 0">${items.join("")}</ul>`);
            continue;
        }

        // Ordered list
        if (/^\s*\d+\.\s+/.test(line)) {
            const items: string[] = [];
            while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
                items.push(`<li>${inlineMd(lines[i].replace(/^\s*\d+\.\s+/, ""))}</li>`);
                i += 1;
            }
            out.push(`<ol style="padding-left:1.4rem;margin:.6rem 0">${items.join("")}</ol>`);
            continue;
        }

        // Paragraph
        const pLines: string[] = [];
        while (
            i < lines.length &&
            lines[i].trim() &&
            !lines[i].trimStart().startsWith("#") &&
            !lines[i].trimStart().startsWith("```") &&
            !lines[i].trimStart().startsWith(">") &&
            !/^\s*[-*+]\s+/.test(lines[i]) &&
            !/^\s*\d+\.\s+/.test(lines[i])
        ) {
            pLines.push(lines[i]);
            i += 1;
        }
        out.push(`<p style="margin:.65rem 0">${inlineMd(pLines.join(" "))}</p>`);
    }

    return out.join("\n");
}

export default function MarkdownToPdfClient() {
    const [markdown, setMarkdown] = useState<string>(SAMPLES.spec);
    const [theme, setTheme] = useState<ThemeId>("modern");
    const [paper, setPaper] = useState<"A4" | "Letter">("A4");
    const [docName, setDocName] = useState("document");
    const [notice, setNotice] = useState("");
    const fileRef = useRef<HTMLInputElement>(null);

    const renderedHtml = useMemo(() => markdownToHtml(markdown), [markdown]);
    const wordCount = useMemo(() => {
        const t = markdown.trim();
        return t ? t.split(/\s+/).length : 0;
    }, [markdown]);

    function buildFullHtmlDocument() {
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docName || "Document")}</title>
<style>
@page { size: ${paper}; margin: 18mm; }
* { box-sizing: border-box; }
body { margin: 0; padding: 24px; max-width: 820px; margin-inline: auto; }
@media print { body { padding: 0; max-width: none; } }
a { color: #1d4ed8; text-decoration: underline; }
hr { border: 0; border-top: 1px solid #cbd5e1; margin: 1.5rem 0; }
${THEMES[theme].css}
</style>
</head>
<body>
${renderedHtml}
</body>
</html>`;
    }

    function printToPdf() {
        const iframe = document.createElement("iframe");
        iframe.style.position = "fixed";
        iframe.style.right = "0";
        iframe.style.bottom = "0";
        iframe.style.width = "0";
        iframe.style.height = "0";
        iframe.style.border = "0";
        document.body.appendChild(iframe);
        const doc = iframe.contentDocument;
        if (!doc) return;
        doc.open();
        doc.write(buildFullHtmlDocument());
        doc.close();
        iframe.onload = () => {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
            setTimeout(() => iframe.remove(), 2000);
        };
        setNotice("Print dialog opened — choose 'Save as PDF' for crisp vector output.");
    }

    function downloadFile(content: string, ext: string, mime: string) {
        const blob = new Blob([content], { type: `${mime};charset=utf-8` });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${docName.trim() || "document"}.${ext}`;
        a.click();
        URL.revokeObjectURL(url);
        setNotice(`Downloaded ${docName.trim() || "document"}.${ext}`);
    }

    async function handleFileUpload(file: File | undefined) {
        if (!file) return;
        const text = await file.text();
        setMarkdown(text);
        setDocName(file.name.replace(/\.(md|markdown|txt)$/i, ""));
        setNotice(`Loaded ${file.name}`);
    }

    return (
        <section aria-label="Markdown to PDF Converter" className="space-y-4">
            <input
                ref={fileRef}
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                className="hidden"
                onChange={(e) => {
                    void handleFileUpload(e.target.files?.[0]);
                    e.target.value = "";
                }}
            />

            {/* Top Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-600 mr-1">Theme:</span>
                    {(Object.entries(THEMES) as [ThemeId, (typeof THEMES)[ThemeId]][]).map(([id, item]) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setTheme(id)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                                theme === id ? "bg-red-700 text-white" : "border border-slate-300 bg-white text-slate-800 hover:border-red-400"
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                        <Upload size={14} /> Upload .md
                    </button>
                    <button type="button" onClick={() => { setMarkdown(SAMPLES.spec); setNotice("Loaded Technical Spec sample."); }} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                        <Sparkles size={14} /> Tech Spec
                    </button>
                    <button type="button" onClick={() => { setMarkdown(SAMPLES.notes); setNotice("Loaded Study Notes sample."); }} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                        <FileText size={14} /> Study Notes
                    </button>
                </div>
            </div>

            {/* Export Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                    <input
                        aria-label="Document file name"
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        className="w-40 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                        placeholder="File name"
                    />
                    <select
                        aria-label="Paper size"
                        value={paper}
                        onChange={(e) => setPaper(e.target.value as "A4" | "Letter")}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                    >
                        <option value="A4">A4 Paper</option>
                        <option value="Letter">US Letter</option>
                    </select>
                    <span className="text-xs text-slate-500">{wordCount} words</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={printToPdf} className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-800">
                        <Printer size={15} /> Save as PDF
                    </button>
                    <button type="button" onClick={() => downloadFile(buildFullHtmlDocument(), "html", "text/html")} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-red-400">
                        <FileCode2 size={14} /> HTML
                    </button>
                    <button type="button" onClick={() => downloadFile(markdown, "md", "text/markdown")} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-red-400">
                        <Download size={14} /> .md
                    </button>
                    <button type="button" onClick={() => { void navigator.clipboard.writeText(renderedHtml); setNotice("Copied rendered HTML."); }} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-red-400">
                        <Copy size={14} /> Copy HTML
                    </button>
                </div>
            </div>

            {notice && <p role="status" className="text-xs font-semibold text-emerald-800">{notice}</p>}

            {/* Split Editor + Live Styled Preview */}
            <div className="grid gap-4 lg:grid-cols-2">
                <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0f172a]">
                    <div className="border-b border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300">
                        Markdown Editor
                    </div>
                    <textarea
                        value={markdown}
                        onChange={(e) => setMarkdown(e.target.value)}
                        spellCheck={false}
                        aria-label="Markdown source editor"
                        className="h-[520px] w-full resize-y bg-transparent p-4 font-mono text-xs leading-6 text-slate-100 focus:outline-none"
                    />
                </div>

                <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
                        Live Styled Preview ({THEMES[theme].label} · {paper})
                    </div>
                    <iframe
                        title="Styled Markdown preview"
                        srcDoc={buildFullHtmlDocument()}
                        className="h-[520px] w-full bg-white"
                    />
                </div>
            </div>

            <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <ShieldCheck size={15} className="text-emerald-700" /> Markdown is rendered and exported 100% locally in your browser.
            </p>
        </section>
    );
}
