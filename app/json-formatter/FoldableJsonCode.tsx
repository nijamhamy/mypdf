"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";

interface FoldRange {
    start: number; // 0-based line index
    end: number;   // 0-based inclusive closing line index
    open: "{" | "[";
    close: "}" | "]";
    depth: number;
    hasTrailingComma: boolean;
}

/**
 * Scans formatted JSON lines and computes exact matching { ... } and [ ... ] fold ranges
 * while safely ignoring braces/brackets inside string literals.
 */
function computeFoldRanges(lines: string[]): Map<number, FoldRange> {
    const ranges = new Map<number, FoldRange>();
    const stack: { line: number; open: "{" | "["; depth: number }[] = [];

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        let inStr = false;
        let escaped = false;

        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (inStr) {
                if (escaped) escaped = false;
                else if (ch === "\\") escaped = true;
                else if (ch === '"') inStr = false;
                continue;
            }
            if (ch === '"') {
                inStr = true;
                continue;
            }
            if (ch === "{" || ch === "[") {
                stack.push({ line: lineIdx, open: ch, depth: stack.length });
            } else if (ch === "}" || ch === "]") {
                const top = stack.pop();
                if (top && lineIdx > top.line) {
                    const expectedClose = top.open === "{" ? "}" : "]";
                    if (ch === expectedClose) {
                        const rest = line.slice(i + 1).trim();
                        ranges.set(top.line, {
                            start: top.line,
                            end: lineIdx,
                            open: top.open,
                            close: expectedClose,
                            depth: top.depth,
                            hasTrailingComma: rest.startsWith(","),
                        });
                    }
                }
            }
        }
    }

    return ranges;
}

/** Lightweight, zero-dependency syntax highlighter for a single JSON line. */
function highlightJsonLine(line: string, dark: boolean): ReactNode[] {
    const tokenRegex = /("(?:\\.|[^"\\])*")(\s*:)?|(\btrue\b|\bfalse\b)|(\bnull\b)|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
    const nodes: ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;

    const clsKey = dark ? "text-sky-300" : "text-blue-800";
    const clsStr = dark ? "text-emerald-300" : "text-emerald-700";
    const clsBool = dark ? "text-purple-400 font-semibold" : "text-purple-700 font-semibold";
    const clsNull = dark ? "text-rose-400 font-semibold" : "text-rose-700 font-semibold";
    const clsNum = dark ? "text-amber-300" : "text-amber-700";
    const clsPunct = dark ? "text-slate-400" : "text-slate-500";

    while ((match = tokenRegex.exec(line)) !== null) {
        if (match.index > lastIndex) {
            nodes.push(
                <span key={key++} className={clsPunct}>
                    {line.slice(lastIndex, match.index)}
                </span>
            );
        }

        const [, strToken, colonPart, boolToken, nullToken, numToken] = match;
        if (strToken !== undefined) {
            if (colonPart) {
                nodes.push(
                    <span key={key++} className={clsKey}>
                        {strToken}
                    </span>
                );
                nodes.push(
                    <span key={key++} className={clsPunct}>
                        {colonPart}
                    </span>
                );
            } else {
                nodes.push(
                    <span key={key++} className={clsStr}>
                        {strToken}
                    </span>
                );
            }
        } else if (boolToken !== undefined) {
            nodes.push(
                <span key={key++} className={clsBool}>
                    {boolToken}
                </span>
            );
        } else if (nullToken !== undefined) {
            nodes.push(
                <span key={key++} className={clsNull}>
                    {nullToken}
                </span>
            );
        } else if (numToken !== undefined) {
            nodes.push(
                <span key={key++} className={clsNum}>
                    {numToken}
                </span>
            );
        }

        lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < line.length) {
        nodes.push(
            <span key={key++} className={clsPunct}>
                {line.slice(lastIndex)}
            </span>
        );
    }

    return nodes;
}

interface FoldableJsonCodeProps {
    code: string;
    dark: boolean;
    wrapLines: boolean;
    emptyMessage: string;
}

export default function FoldableJsonCode({ code, dark, wrapLines, emptyMessage }: FoldableJsonCodeProps) {
    const lines = useMemo(() => (code ? code.split(/\r?\n/) : []), [code]);
    const foldRanges = useMemo(() => computeFoldRanges(lines), [lines]);
    const [folded, setFolded] = useState<Set<number>>(() => new Set());
    const [prevCode, setPrevCode] = useState(code);

    // Reset folded state cleanly when code changes
    if (code !== prevCode) {
        setPrevCode(code);
        if (folded.size > 0) setFolded(new Set());
    }

    const foldableCount = foldRanges.size;

    const toggleFold = (lineIdx: number) => {
        setFolded((prev) => {
            const next = new Set(prev);
            if (next.has(lineIdx)) next.delete(lineIdx);
            else next.add(lineIdx);
            return next;
        });
    };

    const foldAtDepth = (minDepth: number) => {
        const next = new Set<number>();
        for (const [lineIdx, range] of foldRanges.entries()) {
            if (range.depth >= minDepth) next.add(lineIdx);
        }
        setFolded(next);
    };

    const unfoldAll = () => setFolded(new Set());

    if (!code) {
        return (
            <div className="h-[460px] overflow-auto p-4 font-mono text-xs text-slate-500">
                {emptyMessage}
            </div>
        );
    }

    // Build visible rows by skipping lines hidden inside any folded range
    const visibleLines: number[] = [];
    for (let i = 0; i < lines.length; i++) {
        visibleLines.push(i);
        if (folded.has(i)) {
            const range = foldRanges.get(i);
            if (range) i = range.end;
        }
    }

    const gutterCls = dark
        ? "border-slate-800 bg-slate-900/60 text-slate-500"
        : "border-slate-200 bg-slate-100/80 text-slate-400";
    const rowHover = dark ? "hover:bg-slate-800/60" : "hover:bg-slate-200/50";
    const pillCls = dark
        ? "bg-slate-700/90 text-slate-200 hover:bg-slate-600 border-slate-600"
        : "bg-slate-200 text-slate-800 hover:bg-slate-300 border-slate-300";
    const toolbarBtn = dark
        ? "border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white"
        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100";

    return (
        <div className="flex flex-col">
            {/* Code Folding Mini-Bar */}
            {foldableCount > 0 && (
                <div
                    className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-[11px] font-semibold ${
                        dark ? "border-slate-800 bg-slate-900/50 text-slate-400" : "border-slate-200 bg-slate-100/70 text-slate-600"
                    }`}
                >
                    <span>
                        Code Folding · {foldableCount} block{foldableCount === 1 ? "" : "s"}
                        {folded.size > 0 && ` (${folded.size} collapsed)`}
                    </span>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => foldAtDepth(1)}
                            title="Fold all nested blocks (Level 1)"
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 transition ${toolbarBtn}`}
                        >
                            <ChevronsDownUp className="size-3" aria-hidden="true" /> Fold All
                        </button>
                        <button
                            type="button"
                            onClick={() => foldAtDepth(2)}
                            title="Fold deeper blocks (Level 2)"
                            className={`rounded border px-2 py-0.5 transition ${toolbarBtn}`}
                        >
                            L2
                        </button>
                        <button
                            type="button"
                            onClick={unfoldAll}
                            disabled={folded.size === 0}
                            title="Expand all blocks"
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 transition disabled:opacity-40 ${toolbarBtn}`}
                        >
                            <ChevronsUpDown className="size-3" aria-hidden="true" /> Unfold All
                        </button>
                    </div>
                </div>
            )}

            {/* Scrollable Code Viewport with Line Numbers & Fold Arrows */}
            <div className="h-[460px] w-full overflow-auto font-mono text-xs sm:text-[13px] leading-6">
                <div className={wrapLines ? "min-w-full" : "min-w-max"}>
                    {visibleLines.map((lineIdx) => {
                        const line = lines[lineIdx];
                        const range = foldRanges.get(lineIdx);
                        const isFolded = folded.has(lineIdx);
                        const hiddenCount = range ? range.end - range.start : 0;

                        return (
                            <div key={lineIdx} className={`flex items-start ${rowHover}`}>
                                {/* Line Number + Fold Arrow Gutter */}
                                <div
                                    className={`sticky left-0 flex shrink-0 select-none items-center border-r pr-1.5 pl-2 ${gutterCls}`}
                                    style={{ width: "3.75rem" }}
                                >
                                    <span className="w-7 text-right text-[11px]">{lineIdx + 1}</span>
                                    <span className="ml-1 flex w-4 items-center justify-center">
                                        {range ? (
                                            <button
                                                type="button"
                                                onClick={() => toggleFold(lineIdx)}
                                                aria-expanded={!isFolded}
                                                aria-label={
                                                    isFolded
                                                        ? `Expand lines ${lineIdx + 1} to ${range.end + 1}`
                                                        : `Collapse lines ${lineIdx + 1} to ${range.end + 1}`
                                                }
                                                className={`rounded p-0.5 transition ${
                                                    dark
                                                        ? "text-slate-400 hover:bg-slate-700 hover:text-white"
                                                        : "text-slate-500 hover:bg-slate-300 hover:text-slate-900"
                                                }`}
                                            >
                                                {isFolded ? (
                                                    <ChevronRight className="size-3.5" aria-hidden="true" />
                                                ) : (
                                                    <ChevronDown className="size-3.5" aria-hidden="true" />
                                                )}
                                            </button>
                                        ) : null}
                                    </span>
                                </div>

                                {/* Code Content */}
                                <div
                                    className={`flex-1 px-3 ${
                                        wrapLines ? "whitespace-pre-wrap break-words" : "whitespace-pre"
                                    }`}
                                >
                                    {highlightJsonLine(line, dark)}
                                    {isFolded && range && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => toggleFold(lineIdx)}
                                                className={`mx-1.5 inline-flex items-center rounded border px-1.5 py-0 text-[11px] font-sans font-semibold leading-5 transition ${pillCls}`}
                                                title={`Click to expand ${hiddenCount} hidden lines`}
                                            >
                                                … {hiddenCount} {hiddenCount === 1 ? "line" : "lines"}
                                            </button>
                                            <span className={dark ? "text-slate-400" : "text-slate-500"}>
                                                {range.close}
                                                {range.hasTrailingComma ? "," : ""}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
