"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    ArrowDownAZ,
    ArrowUpZA,
    Braces,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Code2,
    Copy,
    Download,
    FileCode2,
    Filter,
    GitCompareArrows,
    Minimize2,
    Moon,
    Search,
    Sparkles,
    Sun,
    Trash2,
    Trees,
    Upload,
    Wand2,
    WrapText,
} from "lucide-react";
import {
    SAMPLE_JSONS,
    analyzeJson,
    convertJson,
    diffJson,
    escapeJsonString,
    formatBytes,
    formatJsonValue,
    queryJsonPath,
    repairJson,
    sortJsonKeys,
    stripEmptyValues,
    unescapeJsonString,
    validateJson,
    type ConvertTarget,
    type IndentOption,
    type JsonValue,
} from "@/lib/json-tools";
import FoldableJsonCode from "./FoldableJsonCode";

type WorkbenchTab = "format" | "tree" | "convert" | "diff";

const CONVERT_META: Record<ConvertTarget, { label: string; ext: string; mime: string }> = {
    typescript: { label: "TypeScript", ext: "ts", mime: "text/typescript" },
    yaml: { label: "YAML", ext: "yaml", mime: "text/yaml" },
    csv: { label: "CSV", ext: "csv", mime: "text/csv" },
    xml: { label: "XML", ext: "xml", mime: "application/xml" },
    schema: { label: "JSON Schema", ext: "schema.json", mime: "application/json" },
};

/* ---------------------------- Tree Node Viewer ---------------------------- */

interface TreeNodeProps {
    name?: string;
    value: JsonValue;
    path: string;
    depth: number;
    expandSignal: number;
    defaultExpanded: boolean;
    search: string;
    dark: boolean;
    onCopy: (text: string, label: string) => void;
}

function matchesSearch(name: string | undefined, value: JsonValue, q: string): boolean {
    if (!q) return true;
    const lower = q.toLowerCase();
    if (name && name.toLowerCase().includes(lower)) return true;
    if (value === null) return "null".includes(lower);
    if (typeof value !== "object") return String(value).toLowerCase().includes(lower);
    if (Array.isArray(value)) return value.some((item, i) => matchesSearch(String(i), item, lower));
    return Object.entries(value).some(([k, v]) => matchesSearch(k, v, lower));
}

function JsonTreeNode({
    name,
    value,
    path,
    depth,
    expandSignal,
    defaultExpanded,
    search,
    dark,
    onCopy,
}: TreeNodeProps) {
    const [open, setOpen] = useState(defaultExpanded);
    const [lastSignal, setLastSignal] = useState(expandSignal);

    if (expandSignal !== lastSignal) {
        setLastSignal(expandSignal);
        setOpen(defaultExpanded);
    }

    const isArray = Array.isArray(value);
    const isObject = value !== null && typeof value === "object" && !isArray;
    const isBranch = isArray || isObject;

    if (search && !matchesSearch(name, value, search)) {
        return null;
    }

    const entries: [string, JsonValue, string][] = isArray
        ? value.map((item, i) => [String(i), item, `${path}[${i}]`])
        : isObject
        ? Object.entries(value).map(([k, v]) => [
              k,
              v,
              /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? `${path}.${k}` : `${path}["${k}"]`,
          ])
        : [];

    const countLabel = isArray ? `[${value.length}]` : isObject ? `{${entries.length}}` : "";
    const keyCls = dark ? "text-sky-300" : "text-blue-800";
    const mutedCls = dark ? "text-slate-400" : "text-slate-500";
    const hoverCls = dark ? "hover:bg-slate-800/80" : "hover:bg-slate-100";

    const renderPrimitive = (v: JsonValue) => {
        if (v === null) return <span className={dark ? "text-rose-400 font-semibold" : "text-rose-700 font-semibold"}>null</span>;
        if (typeof v === "boolean")
            return <span className={dark ? "text-purple-400 font-semibold" : "text-purple-700 font-semibold"}>{String(v)}</span>;
        if (typeof v === "number")
            return <span className={dark ? "text-amber-300" : "text-amber-700"}>{String(v)}</span>;
        return <span className={dark ? "text-emerald-300 break-all" : "text-emerald-700 break-all"}>{JSON.stringify(v)}</span>;
    };

    const effectiveOpen = search ? true : open;

    return (
        <div className="font-mono text-xs sm:text-[13px] leading-6">
            <div
                className={`group flex items-start gap-1.5 rounded px-1.5 py-0.5 ${hoverCls}`}
                style={{ paddingLeft: `${depth * 16 + 6}px` }}
            >
                {isBranch ? (
                    <button
                        type="button"
                        onClick={() => setOpen((prev) => !prev)}
                        aria-label={effectiveOpen ? "Collapse node" : "Expand node"}
                        className={`mt-1 shrink-0 rounded p-0.5 ${mutedCls}`}
                    >
                        {effectiveOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                    </button>
                ) : (
                    <span className="inline-block w-4 shrink-0" />
                )}

                <div className="min-w-0 flex-1">
                    {name !== undefined && (
                        <>
                            <span className={keyCls}>{isNaN(Number(name)) ? `"${name}"` : `[${name}]`}</span>
                            <span className={mutedCls}>: </span>
                        </>
                    )}
                    {isBranch ? (
                        <button
                            type="button"
                            onClick={() => setOpen((prev) => !prev)}
                            className={`rounded px-1 text-xs font-medium ${
                                dark ? "bg-slate-800 text-slate-300" : "bg-slate-200/80 text-slate-700"
                            }`}
                        >
                            {isArray ? "Array" : "Object"} {countLabel}
                        </button>
                    ) : (
                        renderPrimitive(value)
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                        type="button"
                        onClick={() => onCopy(path, `Copied path: ${path}`)}
                        title={`Copy path (${path})`}
                        className={`rounded px-1.5 py-0.5 text-[11px] font-sans font-medium ${
                            dark ? "bg-slate-700 text-slate-200 hover:bg-slate-600" : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                        }`}
                    >
                        Path
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            onCopy(
                                typeof value === "string" ? value : JSON.stringify(value, null, 2),
                                `Copied value at ${path}`
                            )
                        }
                        title="Copy value"
                        className={`rounded px-1.5 py-0.5 text-[11px] font-sans font-medium ${
                            dark ? "bg-slate-700 text-slate-200 hover:bg-slate-600" : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                        }`}
                    >
                        Value
                    </button>
                </div>
            </div>

            {isBranch && effectiveOpen && entries.length > 0 && (
                <div>
                    {entries.map(([k, v, childPath]) => (
                        <JsonTreeNode
                            key={childPath}
                            name={k}
                            value={v}
                            path={childPath}
                            depth={depth + 1}
                            expandSignal={expandSignal}
                            defaultExpanded={defaultExpanded}
                            search={search}
                            dark={dark}
                            onCopy={onCopy}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

/* ----------------------------- Main Workbench ----------------------------- */

export default function JsonFormatterClient() {
    const [input, setInput] = useState<string>(SAMPLE_JSONS.api);
    const [tab, setTab] = useState<WorkbenchTab>("format");
    const [indent, setIndent] = useState<IndentOption>("2");
    const [sortDir, setSortDir] = useState<"none" | "asc" | "desc">("none");
    const [removeEmpty, setRemoveEmpty] = useState(false);
    const [query, setQuery] = useState("");
    const [convertTarget, setConvertTarget] = useState<ConvertTarget>("typescript");
    const [diffRight, setDiffRight] = useState<string>(SAMPLE_JSONS.api.replace('"active": false', '"active": true').replace('"total": 2', '"total": 3'));
    const [treeSearch, setTreeSearch] = useState("");
    const [treeExpandSignal, setTreeExpandSignal] = useState(0);
    const [treeDefaultExpanded, setTreeDefaultExpanded] = useState(true);
    const [darkEditor, setDarkEditor] = useState(true);
    const [wrapLines, setWrapLines] = useState(true);
    const [dragOver, setDragOver] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [escapedOutput, setEscapedOutput] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const inputGutterRef = useRef<HTMLDivElement>(null);

    const showToast = useCallback((msg: string) => {
        setToast(msg);
        setTimeout(() => {
            setToast((curr) => (curr === msg ? null : curr));
        }, 2400);
    }, []);

    const copyText = useCallback(
        async (text: string, label = "Copied to clipboard") => {
            try {
                await navigator.clipboard.writeText(text);
                showToast(label);
            } catch {
                showToast("Copy failed — select and press Ctrl+C");
            }
        },
        [showToast]
    );

    const downloadText = useCallback((content: string, filename: string, mime = "application/json") => {
        const blob = new Blob([content], { type: `${mime};charset=utf-8` });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }, []);

    // Live validation & transformed AST
    const validation = useMemo(() => validateJson(input), [input]);

    const processedValue = useMemo<JsonValue | undefined>(() => {
        if (!validation.valid || validation.value === undefined) return undefined;
        let val = validation.value;
        if (removeEmpty) val = stripEmptyValues(val);
        if (sortDir !== "none") val = sortJsonKeys(val, sortDir);
        if (query.trim() && query.trim() !== "$") {
            val = queryJsonPath(val, query);
        }
        return val;
    }, [validation, removeEmpty, sortDir, query]);

    const formattedOutput = useMemo(() => {
        if (escapedOutput !== null) return escapedOutput;
        if (processedValue === undefined) return "";
        return formatJsonValue(processedValue, indent);
    }, [processedValue, indent, escapedOutput]);

    const stats = useMemo(() => {
        if (!validation.valid || validation.value === undefined) return null;
        return analyzeJson(validation.value, input);
    }, [validation, input]);

    const convertedOutput = useMemo(() => {
        if (processedValue === undefined) return "";
        return convertJson(processedValue, convertTarget);
    }, [processedValue, convertTarget]);

    const diffValidationRight = useMemo(() => validateJson(diffRight), [diffRight]);
    const diffEntries = useMemo(() => {
        if (!validation.valid || validation.value === undefined) return null;
        if (!diffValidationRight.valid || diffValidationRight.value === undefined) return null;
        return diffJson(validation.value, diffValidationRight.value);
    }, [validation, diffValidationRight]);

    /* ------------------------------ Actions ------------------------------ */

    const handleFormatInPlace = (targetIndent: IndentOption = indent) => {
        setEscapedOutput(null);
        setIndent(targetIndent);
        if (processedValue !== undefined) {
            const next = formatJsonValue(processedValue, targetIndent);
            setInput(next);
            setQuery("");
            showToast(targetIndent === "0" ? "Minified JSON" : "Formatted JSON");
        }
    };

    const handleAutoRepair = () => {
        setEscapedOutput(null);
        const { repaired, fixes } = repairJson(input);
        const check = validateJson(repaired);
        if (check.valid && check.value !== undefined) {
            const pretty = formatJsonValue(check.value, indent === "0" ? "2" : indent);
            setInput(pretty);
            showToast(fixes.length ? `Fixed: ${fixes.join(", ")}` : "JSON is already valid!");
        } else {
            setInput(repaired);
            showToast("Applied partial fixes — check remaining syntax error");
        }
    };

    const handleEscape = () => {
        const source = formattedOutput || input;
        setEscapedOutput(escapeJsonString(source));
        showToast("Escaped JSON as string literal");
    };

    const handleUnescape = () => {
        try {
            const unescaped = unescapeJsonString(input);
            setEscapedOutput(null);
            setInput(unescaped);
            showToast("Unescaped JSON string");
        } catch {
            showToast("Input is not an escaped JSON string");
        }
    };

    const handleFileLoad = async (file: File | undefined) => {
        if (!file) return;
        if (file.size > 15 * 1024 * 1024) {
            showToast("File is larger than 15 MB — consider splitting it first");
            return;
        }
        const text = await file.text();
        setEscapedOutput(null);
        setInput(text);
        showToast(`Loaded ${file.name} (${formatBytes(file.size)})`);
    };

    const editorBg = darkEditor
        ? "bg-[#0f172a] text-slate-100 border-slate-800"
        : "bg-slate-50 text-slate-900 border-slate-200";
    const lineCount = Math.max(1, input.split(/\r?\n/).length);
    const outLineCount = Math.max(1, formattedOutput.split(/\r?\n/).length);
    const savingsPct =
        stats && stats.bytes > 0 ? Math.max(0, Math.round((1 - stats.minifiedBytes / stats.bytes) * 100)) : 0;

    return (
        <div
            className="space-y-4"
            onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                void handleFileLoad(e.dataTransfer.files?.[0]);
            }}
        >
            {/* Hidden File Input */}
            <input
                ref={fileInputRef}
                type="file"
                accept=".json,.txt,.geojson,.jsonl,application/json,text/plain"
                className="hidden"
                onChange={(e) => {
                    void handleFileLoad(e.target.files?.[0]);
                    e.target.value = "";
                }}
            />

            {/* Top Mode Tabs + Global Quick Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="JSON Workbench Modes">
                    {(
                        [
                            { id: "format", label: "Format & Validate", icon: Braces },
                            { id: "tree", label: "Tree Explorer", icon: Trees },
                            { id: "convert", label: "Convert (TS / YAML / CSV)", icon: Code2 },
                            { id: "diff", label: "JSON Diff", icon: GitCompareArrows },
                        ] as const
                    ).map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={tab === id}
                            onClick={() => {
                                setEscapedOutput(null);
                                setTab(id);
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                                tab === id
                                    ? "bg-red-700 text-white shadow-sm"
                                    : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                            }`}
                        >
                            <Icon className="size-4" aria-hidden="true" />
                            <span>{label}</span>
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                        <Upload className="size-3.5" aria-hidden="true" /> Upload
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setEscapedOutput(null);
                            setInput(SAMPLE_JSONS.api);
                            setQuery("");
                            showToast("Loaded API response sample");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                        <Sparkles className="size-3.5" aria-hidden="true" /> Sample
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setEscapedOutput(null);
                            setInput(SAMPLE_JSONS.broken);
                            setTab("format");
                            showToast("Loaded broken JSON — click Auto-Fix to repair it!");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                        <Wand2 className="size-3.5" aria-hidden="true" /> Test Auto-Fix
                    </button>
                    <button
                        type="button"
                        onClick={() => setWrapLines((w) => !w)}
                        title="Toggle word wrap"
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                            wrapLines
                                ? "border-blue-300 bg-blue-50 text-blue-800"
                                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                    >
                        <WrapText className="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setDarkEditor((d) => !d)}
                        title={darkEditor ? "Switch to light editor" : "Switch to dark editor"}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                        {darkEditor ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                    </button>
                </div>
            </div>

            {/* Live Status & Stats Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                    {validation.valid ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="size-3.5" aria-hidden="true" /> Valid JSON
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-800 border border-red-200">
                            <AlertCircle className="size-3.5" aria-hidden="true" /> Invalid JSON (Line {validation.error?.line}, Col {validation.error?.column})
                        </span>
                    )}

                    {!validation.valid && (
                        <button
                            type="button"
                            onClick={handleAutoRepair}
                            className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 font-bold text-white hover:bg-amber-600 shadow-xs"
                        >
                            <Wand2 className="size-3.5" aria-hidden="true" /> Auto-Fix JSON
                        </button>
                    )}

                    {toast && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 font-medium text-white">
                            <Check className="size-3" aria-hidden="true" /> {toast}
                        </span>
                    )}
                </div>

                {stats && (
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-600">
                        <span>Size: <strong className="text-slate-900">{formatBytes(stats.bytes)}</strong></span>
                        <span>Minified: <strong className="text-slate-900">{formatBytes(stats.minifiedBytes)}</strong> ({savingsPct}% saved)</span>
                        <span>Keys: <strong className="text-slate-900">{stats.keys}</strong></span>
                        <span>Depth: <strong className="text-slate-900">{stats.maxDepth}</strong></span>
                        <span>Lines: <strong className="text-slate-900">{stats.lines}</strong></span>
                    </div>
                )}
            </div>

            {/* Detailed Error Banner when invalid */}
            {!validation.valid && validation.error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-950">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold">
                            Syntax Error at Line {validation.error.line}, Column {validation.error.column}:
                        </p>
                        <button
                            type="button"
                            onClick={handleAutoRepair}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
                        >
                            <Wand2 className="size-3.5" aria-hidden="true" /> Try Smart Auto-Fix
                        </button>
                    </div>
                    <p className="mt-1 font-mono text-xs text-red-800">{validation.error.message}</p>
                    {validation.error.snippet && (
                        <pre className="mt-2.5 overflow-x-auto rounded-lg bg-red-950 p-3 font-mono text-xs text-red-100">
                            {validation.error.snippet}
                        </pre>
                    )}
                </div>
            )}

            {/* Drag-and-drop visual notice */}
            {dragOver && (
                <div className="rounded-xl border-2 border-dashed border-red-500 bg-red-50 p-6 text-center text-sm font-semibold text-red-800">
                    Drop your .json or .txt file anywhere to load it
                </div>
            )}

            {/* ==================== TAB 1: FORMAT & VALIDATE ==================== */}
            {tab === "format" && (
                <div className="space-y-3">
                    {/* Formatting & Transform Toolbar */}
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
                            {(
                                [
                                    ["2", "2 Spaces"],
                                    ["4", "4 Spaces"],
                                    ["tab", "Tab"],
                                    ["0", "Minify"],
                                ] as const
                            ).map(([opt, label]) => (
                                <button
                                    key={opt}
                                    type="button"
                                    onClick={() => {
                                        setEscapedOutput(null);
                                        setIndent(opt);
                                    }}
                                    className={`rounded-md px-2.5 py-1.5 transition ${
                                        indent === opt ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() => handleFormatInPlace(indent === "0" ? "2" : indent)}
                            disabled={!validation.valid}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-40"
                        >
                            <Braces className="size-3.5" aria-hidden="true" /> Beautify Input
                        </button>

                        <button
                            type="button"
                            onClick={() => handleFormatInPlace("0")}
                            disabled={!validation.valid}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                        >
                            <Minimize2 className="size-3.5" aria-hidden="true" /> Minify
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setEscapedOutput(null);
                                setSortDir((d) => (d === "asc" ? "desc" : d === "desc" ? "none" : "asc"));
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                                sortDir !== "none"
                                    ? "border-blue-400 bg-blue-50 text-blue-800"
                                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                            }`}
                        >
                            {sortDir === "desc" ? <ArrowUpZA className="size-3.5" /> : <ArrowDownAZ className="size-3.5" />}
                            Sort Keys {sortDir === "asc" ? "(A–Z)" : sortDir === "desc" ? "(Z–A)" : ""}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setEscapedOutput(null);
                                setRemoveEmpty((r) => !r);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                                removeEmpty
                                    ? "border-purple-400 bg-purple-50 text-purple-800"
                                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                            }`}
                        >
                            <Filter className="size-3.5" aria-hidden="true" /> Strip Nulls
                        </button>

                        <button
                            type="button"
                            onClick={handleEscape}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                        >
                            Escape
                        </button>

                        <button
                            type="button"
                            onClick={handleUnescape}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                        >
                            Unescape
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setEscapedOutput(null);
                                setInput("");
                                setQuery("");
                            }}
                            className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                            <Trash2 className="size-3.5" aria-hidden="true" /> Clear
                        </button>
                    </div>

                    {/* JSONPath Filter Bar */}
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                        <Search className="size-4 text-slate-400 shrink-0" aria-hidden="true" />
                        <label htmlFor="jsonpath-query" className="text-xs font-semibold text-slate-700 shrink-0">
                            JSONPath Query:
                        </label>
                        <input
                            id="jsonpath-query"
                            type="text"
                            value={query}
                            onChange={(e) => {
                                setEscapedOutput(null);
                                setQuery(e.target.value);
                            }}
                            placeholder="e.g. $.users[*].email or $.users[0].profile"
                            className="min-w-[200px] flex-1 bg-transparent font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery("")}
                                className="rounded px-2 py-0.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                            >
                                Reset
                            </button>
                        )}
                    </div>

                    {/* Dual Split Editor */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {/* Left: Input */}
                        <div className={`flex flex-col overflow-hidden rounded-2xl border ${editorBg}`}>
                            <div
                                className={`flex items-center justify-between border-b px-3.5 py-2 text-xs font-semibold ${
                                    darkEditor ? "border-slate-800 bg-slate-900/90 text-slate-300" : "border-slate-200 bg-white text-slate-700"
                                }`}
                            >
                                <span>Input JSON ({lineCount} lines)</span>
                                <button
                                    type="button"
                                    onClick={() => void copyText(input, "Copied raw input")}
                                    className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-700/40"
                                >
                                    <Copy className="size-3.5" /> Copy
                                </button>
                            </div>
                            <div className="relative flex h-[492px] overflow-hidden">
                                <div
                                    ref={inputGutterRef}
                                    aria-hidden="true"
                                    className={`w-12 shrink-0 select-none overflow-hidden border-r py-3.5 pr-2 text-right font-mono text-[11px] leading-6 ${
                                        darkEditor
                                            ? "border-slate-800 bg-slate-900/60 text-slate-500"
                                            : "border-slate-200 bg-slate-100/80 text-slate-400"
                                    }`}
                                >
                                    {Array.from({ length: lineCount }, (_, idx) => {
                                        const isErrLine = !validation.valid && validation.error?.line === idx + 1;
                                        return (
                                            <div
                                                key={idx}
                                                className={isErrLine ? "bg-red-600/80 font-bold text-white pr-1 -mr-1 rounded-l" : undefined}
                                            >
                                                {idx + 1}
                                            </div>
                                        );
                                    })}
                                </div>
                                <textarea
                                    value={input}
                                    onChange={(e) => {
                                        setEscapedOutput(null);
                                        setInput(e.target.value);
                                    }}
                                    onScroll={(e) => {
                                        if (inputGutterRef.current) {
                                            inputGutterRef.current.scrollTop = e.currentTarget.scrollTop;
                                        }
                                    }}
                                    spellCheck={false}
                                    aria-label="JSON Input Editor"
                                    placeholder="Paste your JSON here or drag & drop a .json file..."
                                    className={`h-full w-full resize-none bg-transparent p-3.5 font-mono text-xs sm:text-[13px] leading-6 focus:outline-none ${
                                        wrapLines ? "whitespace-pre-wrap break-words" : "whitespace-pre overflow-x-auto"
                                    }`}
                                />
                            </div>
                        </div>

                        {/* Right: Formatted Output with VS Code-style Code Folding */}
                        <div className={`flex flex-col overflow-hidden rounded-2xl border ${editorBg}`}>
                            <div
                                className={`flex items-center justify-between border-b px-3.5 py-2 text-xs font-semibold ${
                                    darkEditor ? "border-slate-800 bg-slate-900/90 text-slate-300" : "border-slate-200 bg-white text-slate-700"
                                }`}
                            >
                                <span>
                                    {escapedOutput !== null
                                        ? "Escaped JSON String"
                                        : query.trim()
                                        ? `Query Result (${outLineCount} lines)`
                                        : `Formatted Output (${outLineCount} lines)`}
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        disabled={!formattedOutput}
                                        onClick={() => void copyText(formattedOutput, "Copied formatted JSON")}
                                        className="inline-flex items-center gap-1 rounded bg-red-700 px-2.5 py-1 text-white hover:bg-red-800 disabled:opacity-40"
                                    >
                                        <Copy className="size-3.5" /> Copy
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!formattedOutput}
                                        onClick={() => downloadText(formattedOutput, "formatted.json", "application/json")}
                                        className="inline-flex items-center gap-1 rounded border border-slate-500/50 px-2.5 py-1 hover:bg-slate-700/40 disabled:opacity-40"
                                    >
                                        <Download className="size-3.5" /> .json
                                    </button>
                                </div>
                            </div>
                            <FoldableJsonCode
                                code={formattedOutput}
                                dark={darkEditor}
                                wrapLines={wrapLines}
                                emptyMessage={
                                    validation.valid
                                        ? "Empty result"
                                        : "Fix syntax errors on the left (or click Auto-Fix) to preview formatted JSON."
                                }
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* ==================== TAB 2: TREE EXPLORER ==================== */}
            {tab === "tree" && (
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="search"
                                value={treeSearch}
                                onChange={(e) => setTreeSearch(e.target.value)}
                                placeholder="Filter keys or values in tree..."
                                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-red-600 focus:outline-none"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setTreeDefaultExpanded(true);
                                setTreeExpandSignal((s) => s + 1);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                        >
                            Expand All
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setTreeDefaultExpanded(false);
                                setTreeExpandSignal((s) => s + 1);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                        >
                            Collapse All
                        </button>
                    </div>

                    <div className={`min-h-[420px] max-h-[600px] overflow-auto rounded-2xl border p-4 ${editorBg}`}>
                        {processedValue !== undefined ? (
                            <JsonTreeNode
                                value={processedValue}
                                path="$"
                                depth={0}
                                expandSignal={treeExpandSignal}
                                defaultExpanded={treeDefaultExpanded}
                                search={treeSearch}
                                dark={darkEditor}
                                onCopy={(txt, lbl) => void copyText(txt, lbl)}
                            />
                        ) : (
                            <p className="text-sm text-slate-400">
                                Enter valid JSON in the Format tab (or click Auto-Fix) to explore the interactive tree.
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* ==================== TAB 3: DEVELOPER CONVERTERS ==================== */}
            {tab === "convert" && (
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                        <div className="flex flex-wrap gap-1.5">
                            {(Object.keys(CONVERT_META) as ConvertTarget[]).map((target) => (
                                <button
                                    key={target}
                                    type="button"
                                    onClick={() => setConvertTarget(target)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                        convertTarget === target
                                            ? "bg-slate-900 text-white"
                                            : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                                    }`}
                                >
                                    <FileCode2 className="size-3.5" aria-hidden="true" />
                                    {CONVERT_META[target].label}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={!convertedOutput}
                                onClick={() => void copyText(convertedOutput, `Copied ${CONVERT_META[convertTarget].label}`)}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-40"
                            >
                                <Copy className="size-3.5" /> Copy
                            </button>
                            <button
                                type="button"
                                disabled={!convertedOutput}
                                onClick={() =>
                                    downloadText(
                                        convertedOutput,
                                        `converted.${CONVERT_META[convertTarget].ext}`,
                                        CONVERT_META[convertTarget].mime
                                    )
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                            >
                                <Download className="size-3.5" /> .{CONVERT_META[convertTarget].ext}
                            </button>
                        </div>
                    </div>

                    <div className={`overflow-hidden rounded-2xl border ${editorBg}`}>
                        <div
                            className={`border-b px-3.5 py-2 text-xs font-semibold ${
                                darkEditor ? "border-slate-800 bg-slate-900/90 text-slate-300" : "border-slate-200 bg-white text-slate-700"
                            }`}
                        >
                            JSON → {CONVERT_META[convertTarget].label}
                        </div>
                        <pre className="h-[460px] overflow-auto p-4 font-mono text-xs sm:text-[13px] leading-6 whitespace-pre">
                            {convertedOutput || "Fix JSON syntax errors to generate converted output."}
                        </pre>
                    </div>
                </div>
            )}

            {/* ==================== TAB 4: JSON DIFF / COMPARE ==================== */}
            {tab === "diff" && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className={`flex flex-col overflow-hidden rounded-2xl border ${editorBg}`}>
                            <div
                                className={`flex items-center justify-between border-b px-3.5 py-2 text-xs font-semibold ${
                                    darkEditor ? "border-slate-800 bg-slate-900/90 text-slate-300" : "border-slate-200 bg-white text-slate-700"
                                }`}
                            >
                                <span>Original JSON (Left / A)</span>
                                <span className={validation.valid ? "text-emerald-400" : "text-red-400"}>
                                    {validation.valid ? "Valid" : "Invalid"}
                                </span>
                            </div>
                            <textarea
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                spellCheck={false}
                                aria-label="Original JSON for Diff"
                                className="h-[260px] w-full resize-y bg-transparent p-3.5 font-mono text-xs leading-5 focus:outline-none"
                            />
                        </div>

                        <div className={`flex flex-col overflow-hidden rounded-2xl border ${editorBg}`}>
                            <div
                                className={`flex items-center justify-between border-b px-3.5 py-2 text-xs font-semibold ${
                                    darkEditor ? "border-slate-800 bg-slate-900/90 text-slate-300" : "border-slate-200 bg-white text-slate-700"
                                }`}
                            >
                                <span>Modified JSON (Right / B)</span>
                                <span className={diffValidationRight.valid ? "text-emerald-400" : "text-red-400"}>
                                    {diffValidationRight.valid ? "Valid" : "Invalid"}
                                </span>
                            </div>
                            <textarea
                                value={diffRight}
                                onChange={(e) => setDiffRight(e.target.value)}
                                spellCheck={false}
                                aria-label="Modified JSON for Diff"
                                className="h-[260px] w-full resize-y bg-transparent p-3.5 font-mono text-xs leading-5 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <h2 className="text-sm font-bold text-slate-900">
                                Structural Diff Results
                            </h2>
                            {diffEntries && (
                                <span className="text-xs font-semibold text-slate-600">
                                    {diffEntries.length === 0
                                        ? "Identical JSON structures"
                                        : `${diffEntries.length} difference${diffEntries.length === 1 ? "" : "s"} found`}
                                </span>
                            )}
                        </div>

                        {diffEntries === null ? (
                            <p className="mt-3 text-sm text-red-700">
                                Both Left and Right inputs must be valid JSON to compare differences.
                            </p>
                        ) : diffEntries.length === 0 ? (
                            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-emerald-700">
                                <CheckCircle2 className="size-4" /> No differences found — both JSON payloads are semantically identical.
                            </p>
                        ) : (
                            <ul className="mt-3 space-y-2">
                                {diffEntries.map((entry, idx) => (
                                    <li
                                        key={`${entry.path}-${idx}`}
                                        className={`rounded-xl border p-3 font-mono text-xs ${
                                            entry.type === "added"
                                                ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                                                : entry.type === "removed"
                                                ? "border-red-200 bg-red-50 text-red-950"
                                                : "border-amber-200 bg-amber-50 text-amber-950"
                                        }`}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                                            <span>
                                                {entry.type === "added" ? "+ ADDED" : entry.type === "removed" ? "- REMOVED" : "~ CHANGED"}{" "}
                                                {entry.path}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => void copyText(entry.path, `Copied ${entry.path}`)}
                                                className="rounded bg-white/80 px-2 py-0.5 font-sans text-[11px] text-slate-700 hover:bg-white"
                                            >
                                                Copy Path
                                            </button>
                                        </div>
                                        {entry.before !== undefined && (
                                            <div className="mt-1 text-red-800 break-all">
                                                - {JSON.stringify(entry.before)}
                                            </div>
                                        )}
                                        {entry.after !== undefined && (
                                            <div className="mt-1 text-emerald-800 break-all">
                                                + {JSON.stringify(entry.after)}
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
