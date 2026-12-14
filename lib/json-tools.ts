export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export type JsonObject = { [key: string]: JsonValue };
export type JsonArray = JsonValue[];

export interface JsonErrorDetail {
    message: string;
    line: number;
    column: number;
    position: number;
    snippet: string;
}

export interface JsonValidationResult {
    valid: boolean;
    value?: JsonValue;
    error?: JsonErrorDetail;
}

export interface JsonStats {
    bytes: number;
    minifiedBytes: number;
    lines: number;
    keys: number;
    arrays: number;
    objects: number;
    primitives: number;
    maxDepth: number;
}

export interface DiffEntry {
    path: string;
    type: "added" | "removed" | "changed";
    before?: JsonValue;
    after?: JsonValue;
}

export type IndentOption = "2" | "4" | "tab" | "0";
export type ConvertTarget = "typescript" | "yaml" | "csv" | "xml" | "schema";

/* --------------------------- Validation & Errors -------------------------- */

function positionToLineCol(source: string, position: number): { line: number; column: number } {
    const safePos = Math.max(0, Math.min(position, source.length));
    let line = 1;
    let column = 1;
    for (let i = 0; i < safePos; i++) {
        if (source[i] === "\n") {
            line += 1;
            column = 1;
        } else {
            column += 1;
        }
    }
    return { line, column };
}

function buildErrorSnippet(source: string, line: number, column: number): string {
    const lines = source.split(/\r?\n/);
    const idx = Math.max(0, Math.min(line - 1, lines.length - 1));
    const start = Math.max(0, idx - 1);
    const end = Math.min(lines.length - 1, idx + 1);
    const out: string[] = [];
    for (let i = start; i <= end; i++) {
        const prefix = `${String(i + 1).padStart(4, " ")} | `;
        out.push(`${prefix}${lines[i] ?? ""}`);
        if (i === idx) {
            out.push(`${" ".repeat(prefix.length + Math.max(0, column - 1))}^`);
        }
    }
    return out.join("\n");
}

export function validateJson(source: string): JsonValidationResult {
    const trimmed = source.trim();
    if (!trimmed) {
        return {
            valid: false,
            error: {
                message: "Input is empty. Paste JSON, upload a .json file, or load a sample.",
                line: 1,
                column: 1,
                position: 0,
                snippet: "",
            },
        };
    }

    try {
        const value = JSON.parse(source) as JsonValue;
        return { valid: true, value };
    } catch (err) {
        const rawMsg = err instanceof Error ? err.message : "Invalid JSON";
        let line = 1;
        let column = 1;
        let position = 0;

        const lineColMatch = rawMsg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
        const posMatch = rawMsg.match(/position\s+(\d+)/i);

        if (lineColMatch) {
            line = Number(lineColMatch[1]) || 1;
            column = Number(lineColMatch[2]) || 1;
        } else if (posMatch) {
            position = Number(posMatch[1]) || 0;
            const lc = positionToLineCol(source, position);
            line = lc.line;
            column = lc.column;
        } else {
            const lc = positionToLineCol(source, source.length);
            line = lc.line;
            column = lc.column;
            position = source.length;
        }

        return {
            valid: false,
            error: {
                message: rawMsg,
                line,
                column,
                position,
                snippet: buildErrorSnippet(source, line, column),
            },
        };
    }
}

/* ----------------------------- Smart Auto-Fix ----------------------------- */

/**
 * Repairs common non-standard JSON / JSON5 / JSONC mistakes:
 * - // and /* *\/ comments
 * - trailing commas
 * - single-quoted strings and keys
 * - unquoted object keys
 * - Python/JS literals (True, False, None, undefined)
 */
export function repairJson(source: string): { repaired: string; fixes: string[] } {
    let out = source.replace(/^\uFEFF/, "").trim();
    const fixes: string[] = [];

    // 1. Strip comments outside of strings
    let stripped = "";
    let inStr: '"' | "'" | null = null;
    let escaped = false;
    let removedComment = false;

    for (let i = 0; i < out.length; i++) {
        const ch = out[i];
        const next = out[i + 1];

        if (inStr) {
            stripped += ch;
            if (escaped) {
                escaped = false;
            } else if (ch === "\\") {
                escaped = true;
            } else if (ch === inStr) {
                inStr = null;
            }
            continue;
        }

        if (ch === '"' || ch === "'") {
            inStr = ch;
            stripped += ch;
            continue;
        }

        if (ch === "/" && next === "/") {
            removedComment = true;
            i += 2;
            while (i < out.length && out[i] !== "\n") i++;
            if (i < out.length) stripped += "\n";
            continue;
        }

        if (ch === "/" && next === "*") {
            removedComment = true;
            i += 2;
            while (i < out.length && !(out[i] === "*" && out[i + 1] === "/")) i++;
            i += 1;
            continue;
        }

        stripped += ch;
    }

    if (removedComment) {
        out = stripped;
        fixes.push("Removed comments");
    }

    // 2. Convert single-quoted strings to double-quoted strings
    let convertedQuotes = false;
    let quoteFixed = "";
    inStr = null;
    escaped = false;
    for (let i = 0; i < out.length; i++) {
        const ch = out[i];
        if (inStr === '"') {
            quoteFixed += ch;
            if (escaped) escaped = false;
            else if (ch === "\\") escaped = true;
            else if (ch === '"') inStr = null;
        } else if (inStr === "'") {
            if (escaped) {
                quoteFixed += ch === "'" ? "'" : `\\${ch}`;
                escaped = false;
            } else if (ch === "\\") {
                escaped = true;
            } else if (ch === "'") {
                quoteFixed += '"';
                inStr = null;
            } else if (ch === '"') {
                quoteFixed += '\\"';
            } else {
                quoteFixed += ch;
            }
        } else if (ch === '"') {
            inStr = '"';
            quoteFixed += ch;
        } else if (ch === "'") {
            inStr = "'";
            convertedQuotes = true;
            quoteFixed += '"';
        } else {
            quoteFixed += ch;
        }
    }
    if (convertedQuotes) {
        out = quoteFixed;
        fixes.push("Converted single quotes to double quotes");
    }

    // 3. Quote unquoted object keys
    const keyFixed = out.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)(\s*:)/g, '$1"$2"$3');
    if (keyFixed !== out) {
        out = keyFixed;
        fixes.push("Quoted unquoted object keys");
    }

    // 4. Replace Python/JS literals outside quotes
    const litFixed = out
        .replace(/(:\s*|[\[,]\s*)True(?=\s*[,}\]])/g, "$1true")
        .replace(/(:\s*|[\[,]\s*)False(?=\s*[,}\]])/g, "$1false")
        .replace(/(:\s*|[\[,]\s*)(?:None|undefined)(?=\s*[,}\]])/g, "$1null");
    if (litFixed !== out) {
        out = litFixed;
        fixes.push("Replaced Python/JS literals (True/False/None/undefined)");
    }

    // 5. Remove trailing commas
    const commaFixed = out.replace(/,\s*([}\]])/g, "$1");
    if (commaFixed !== out) {
        out = commaFixed;
        fixes.push("Removed trailing commas");
    }

    return { repaired: out, fixes };
}

/* ---------------------------- Transform Helpers --------------------------- */

export function sortJsonKeys(value: JsonValue, direction: "asc" | "desc" = "asc"): JsonValue {
    if (Array.isArray(value)) {
        return value.map((item) => sortJsonKeys(item, direction));
    }
    if (value !== null && typeof value === "object") {
        const keys = Object.keys(value).sort((a, b) =>
            direction === "asc" ? a.localeCompare(b) : b.localeCompare(a)
        );
        const sorted: JsonObject = {};
        for (const k of keys) {
            sorted[k] = sortJsonKeys(value[k], direction);
        }
        return sorted;
    }
    return value;
}

export function stripEmptyValues(value: JsonValue): JsonValue {
    if (Array.isArray(value)) {
        return value
            .map((item) => stripEmptyValues(item))
            .filter((item) => item !== null && item !== "");
    }
    if (value !== null && typeof value === "object") {
        const cleaned: JsonObject = {};
        for (const [k, v] of Object.entries(value)) {
            if (v === null || v === "") continue;
            const next = stripEmptyValues(v);
            if (Array.isArray(next) && next.length === 0) continue;
            if (next !== null && typeof next === "object" && !Array.isArray(next) && Object.keys(next).length === 0) {
                continue;
            }
            cleaned[k] = next;
        }
        return cleaned;
    }
    return value;
}

export function formatJsonValue(value: JsonValue, indent: IndentOption): string {
    if (indent === "0") return JSON.stringify(value);
    if (indent === "tab") return JSON.stringify(value, null, "\t");
    return JSON.stringify(value, null, Number(indent));
}

export function escapeJsonString(source: string): string {
    return JSON.stringify(source);
}

export function unescapeJsonString(source: string): string {
    const trimmed = source.trim();
    if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
        const parsed = JSON.parse(trimmed);
        if (typeof parsed === "string") return parsed;
    }
    return JSON.parse(`"${trimmed.replace(/(?<!\\)"/g, '\\"')}"`);
}

/* ---------------------------------- Stats --------------------------------- */

export function analyzeJson(value: JsonValue, rawText: string): JsonStats {
    let keys = 0;
    let arrays = 0;
    let objects = 0;
    let primitives = 0;
    let maxDepth = 0;

    function walk(node: JsonValue, depth: number) {
        if (depth > maxDepth) maxDepth = depth;
        if (Array.isArray(node)) {
            arrays += 1;
            for (const item of node) walk(item, depth + 1);
        } else if (node !== null && typeof node === "object") {
            objects += 1;
            const entries = Object.entries(node);
            keys += entries.length;
            for (const [, v] of entries) walk(v, depth + 1);
        } else {
            primitives += 1;
        }
    }

    walk(value, 0);
    const enc = new TextEncoder();
    const bytes = enc.encode(rawText).length;
    const minifiedBytes = enc.encode(JSON.stringify(value)).length;
    const lines = rawText ? rawText.split(/\r?\n/).length : 0;

    return { bytes, minifiedBytes, lines, keys, arrays, objects, primitives, maxDepth };
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/* ----------------------------- JSONPath Query ----------------------------- */

/**
 * Supports practical developer JSONPath expressions:
 * $, $.a.b, $.items[0].name, $.items[*].id, a.b[2]
 */
export function queryJsonPath(root: JsonValue, rawQuery: string): JsonValue {
    const q = rawQuery.trim();
    if (!q || q === "$") return root;

    const clean = q.startsWith("$.") ? q.slice(2) : q.startsWith("$") ? q.slice(1) : q;
    const tokens: (string | number | "*")[] = [];
    const regex = /\[(\*|\d+|"[^"]+"|'[^']+')\]|([^.\[\]]+)/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(clean)) !== null) {
        if (match[1] !== undefined) {
            const bracket = match[1];
            if (bracket === "*") tokens.push("*");
            else if (/^\d+$/.test(bracket)) tokens.push(Number(bracket));
            else tokens.push(bracket.slice(1, -1));
        } else if (match[2] !== undefined) {
            tokens.push(match[2]);
        }
    }

    function resolve(current: JsonValue, idx: number): JsonValue | undefined {
        if (idx >= tokens.length) return current;
        const token = tokens[idx];

        if (token === "*") {
            if (Array.isArray(current)) {
                return current
                    .map((item) => resolve(item, idx + 1))
                    .filter((item): item is JsonValue => item !== undefined);
            }
            if (current !== null && typeof current === "object") {
                return Object.values(current)
                    .map((item) => resolve(item, idx + 1))
                    .filter((item): item is JsonValue => item !== undefined);
            }
            return undefined;
        }

        if (typeof token === "number") {
            if (Array.isArray(current) && token >= 0 && token < current.length) {
                return resolve(current[token], idx + 1);
            }
            return undefined;
        }

        if (current !== null && typeof current === "object" && !Array.isArray(current) && token in current) {
            return resolve(current[token], idx + 1);
        }

        return undefined;
    }

    const result = resolve(root, 0);
    return result === undefined ? null : result;
}

/* ------------------------------- JSON Diff -------------------------------- */

export function diffJson(left: JsonValue, right: JsonValue, path = "$"): DiffEntry[] {
    if (left === right) return [];

    const leftIsArr = Array.isArray(left);
    const rightIsArr = Array.isArray(right);

    if (leftIsArr && rightIsArr) {
        const diffs: DiffEntry[] = [];
        const maxLen = Math.max(left.length, right.length);
        for (let i = 0; i < maxLen; i++) {
            const itemPath = `${path}[${i}]`;
            if (i >= left.length) {
                diffs.push({ path: itemPath, type: "added", after: right[i] });
            } else if (i >= right.length) {
                diffs.push({ path: itemPath, type: "removed", before: left[i] });
            } else {
                diffs.push(...diffJson(left[i], right[i], itemPath));
            }
        }
        return diffs;
    }

    const leftIsObj = left !== null && typeof left === "object" && !leftIsArr;
    const rightIsObj = right !== null && typeof right === "object" && !rightIsArr;

    if (leftIsObj && rightIsObj) {
        const diffs: DiffEntry[] = [];
        const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
        for (const key of keys) {
            const nextPath = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? `${path}.${key}` : `${path}["${key}"]`;
            if (!(key in left)) {
                diffs.push({ path: nextPath, type: "added", after: right[key] });
            } else if (!(key in right)) {
                diffs.push({ path: nextPath, type: "removed", before: left[key] });
            } else {
                diffs.push(...diffJson(left[key], right[key], nextPath));
            }
        }
        return diffs;
    }

    return [{ path, type: "changed", before: left, after: right }];
}

/* --------------------------- Developer Converters ------------------------- */

function toPascalCase(raw: string): string {
    const cleaned = raw
        .replace(/[^A-Za-z0-9]+/g, " ")
        .trim()
        .split(/\s+/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join("");
    if (!cleaned) return "Item";
    return /^[0-9]/.test(cleaned) ? `T${cleaned}` : cleaned;
}

export function jsonToTypeScript(value: JsonValue, rootName = "Root"): string {
    const interfaces = new Map<string, string>();

    function uniqueName(base: string): string {
        let candidate = toPascalCase(base);
        let n = 2;
        while (interfaces.has(candidate)) {
            candidate = `${toPascalCase(base)}${n}`;
            n += 1;
        }
        return candidate;
    }

    function infer(node: JsonValue, nameHint: string): string {
        if (node === null) return "null";
        if (typeof node === "string") return "string";
        if (typeof node === "number") return "number";
        if (typeof node === "boolean") return "boolean";

        if (Array.isArray(node)) {
            if (node.length === 0) return "unknown[]";
            const allObjects = node.every((item) => item !== null && typeof item === "object" && !Array.isArray(item));
            if (allObjects) {
                const merged: Record<string, { types: Set<string>; count: number }> = {};
                const objects = node as JsonObject[];
                const itemName = uniqueName(nameHint.endsWith("s") ? nameHint.slice(0, -1) : `${nameHint}Item`);
                interfaces.set(itemName, "");
                for (const obj of objects) {
                    for (const [k, v] of Object.entries(obj)) {
                        if (!merged[k]) merged[k] = { types: new Set(), count: 0 };
                        merged[k].count += 1;
                        merged[k].types.add(infer(v, k));
                    }
                }
                const lines = Object.entries(merged).map(([k, info]) => {
                    const optional = info.count < objects.length ? "?" : "";
                    const keyStr = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
                    return `  ${keyStr}${optional}: ${[...info.types].join(" | ")};`;
                });
                interfaces.set(itemName, `export interface ${itemName} {\n${lines.join("\n")}\n}`);
                return `${itemName}[]`;
            }

            const types = new Set(node.map((item) => infer(item, `${nameHint}Item`)));
            const joined = [...types].join(" | ");
            return types.size > 1 ? `(${joined})[]` : `${joined}[]`;
        }

        const ifaceName = uniqueName(nameHint);
        interfaces.set(ifaceName, "");
        const lines = Object.entries(node).map(([k, v]) => {
            const keyStr = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
            return `  ${keyStr}: ${infer(v, k)};`;
        });
        interfaces.set(ifaceName, `export interface ${ifaceName} {\n${lines.join("\n")}\n}`);
        return ifaceName;
    }

    const rootType = infer(value, rootName);
    const blocks = [...interfaces.values()].filter(Boolean);
    if (blocks.length === 0) {
        return `export type ${rootName} = ${rootType};`;
    }
    if (!interfaces.has(rootName)) {
        blocks.unshift(`export type ${rootName} = ${rootType};`);
    }
    return blocks.join("\n\n");
}

function formatYamlScalar(value: JsonPrimitive): string {
    if (value === null) return "null";
    if (typeof value === "boolean" || typeof value === "number") return String(value);
    if (value === "") return '""';
    if (
        /^(true|false|null|yes|no|on|off|~)$/i.test(value) ||
        /^[-+]?\d+(\.\d+)?$/.test(value) ||
        /[:#\-\[\]{},&*!|>'"%@`\n\r]/.test(value) ||
        /^\s|\s$/.test(value)
    ) {
        return JSON.stringify(value);
    }
    return value;
}

export function jsonToYaml(value: JsonValue, indent = 0): string {
    const pad = "  ".repeat(indent);
    if (value === null || typeof value !== "object") {
        return formatYamlScalar(value);
    }
    if (Array.isArray(value)) {
        if (value.length === 0) return "[]";
        return value
            .map((item) => {
                if (item !== null && typeof item === "object") {
                    const nested = jsonToYaml(item, indent + 1);
                    if (Array.isArray(item) && item.length === 0) return `${pad}- []`;
                    if (!Array.isArray(item) && Object.keys(item).length === 0) return `${pad}- {}`;
                    const lines = nested.split("\n");
                    const first = lines[0].trimStart();
                    const rest = lines.slice(1).join("\n");
                    return rest ? `${pad}- ${first}\n${rest}` : `${pad}- ${first}`;
                }
                return `${pad}- ${formatYamlScalar(item)}`;
            })
            .join("\n");
    }

    const entries = Object.entries(value);
    if (entries.length === 0) return "{}";
    return entries
        .map(([k, v]) => {
            const key = /^[A-Za-z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
            if (v !== null && typeof v === "object") {
                if (Array.isArray(v) && v.length === 0) return `${pad}${key}: []`;
                if (!Array.isArray(v) && Object.keys(v).length === 0) return `${pad}${key}: {}`;
                return `${pad}${key}:\n${jsonToYaml(v, indent + 1)}`;
            }
            return `${pad}${key}: ${formatYamlScalar(v)}`;
        })
        .join("\n");
}

function flattenObject(obj: JsonObject, prefix = "", out: Record<string, string> = {}): Record<string, string> {
    for (const [k, v] of Object.entries(obj)) {
        const key = prefix ? `${prefix}.${k}` : k;
        if (v !== null && typeof v === "object" && !Array.isArray(v)) {
            flattenObject(v, key, out);
        } else if (Array.isArray(v)) {
            out[key] = JSON.stringify(v);
        } else {
            out[key] = v === null ? "" : String(v);
        }
    }
    return out;
}

function csvCell(value: string): string {
    if (/[",\r\n]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
}

export function jsonToCsv(value: JsonValue): string {
    const rows: Record<string, string>[] = [];

    if (Array.isArray(value)) {
        for (const item of value) {
            if (item !== null && typeof item === "object" && !Array.isArray(item)) {
                rows.push(flattenObject(item));
            } else {
                rows.push({ value: item === null ? "" : typeof item === "object" ? JSON.stringify(item) : String(item) });
            }
        }
    } else if (value !== null && typeof value === "object") {
        // If object contains a top-level array of objects, convert that array if it's the only key; otherwise flatten root object
        const entries = Object.entries(value);
        if (
            entries.length === 1 &&
            Array.isArray(entries[0][1]) &&
            entries[0][1].every((x) => x !== null && typeof x === "object" && !Array.isArray(x))
        ) {
            for (const item of entries[0][1] as JsonObject[]) rows.push(flattenObject(item));
        } else {
            rows.push(flattenObject(value));
        }
    } else {
        return `value\n${csvCell(value === null ? "" : String(value))}`;
    }

    const headers = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    if (headers.length === 0) return "";
    const lines = [headers.map(csvCell).join(",")];
    for (const row of rows) {
        lines.push(headers.map((h) => csvCell(row[h] ?? "")).join(","));
    }
    return lines.join("\n");
}

function escapeXml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function safeXmlTag(name: string): string {
    const cleaned = name.replace(/[^A-Za-z0-9_.-]/g, "_");
    return /^[A-Za-z_]/.test(cleaned) ? cleaned : `item_${cleaned || "node"}`;
}

export function jsonToXml(value: JsonValue, rootTag = "root"): string {
    function nodeToXml(node: JsonValue, tag: string, depth: number): string {
        const pad = "  ".repeat(depth);
        const safeTag = safeXmlTag(tag);
        if (node === null) return `${pad}<${safeTag} />`;
        if (typeof node !== "object") {
            return `${pad}<${safeTag}>${escapeXml(String(node))}</${safeTag}>`;
        }
        if (Array.isArray(node)) {
            if (node.length === 0) return `${pad}<${safeTag} />`;
            const children = node.map((item) => nodeToXml(item, "item", depth + 1)).join("\n");
            return `${pad}<${safeTag}>\n${children}\n${pad}</${safeTag}>`;
        }
        const entries = Object.entries(node);
        if (entries.length === 0) return `${pad}<${safeTag} />`;
        const children = entries.map(([k, v]) => nodeToXml(v, k, depth + 1)).join("\n");
        return `${pad}<${safeTag}>\n${children}\n${pad}</${safeTag}>`;
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n${nodeToXml(value, rootTag, 0)}`;
}

export function jsonToSchema(value: JsonValue): string {
    function inferSchema(node: JsonValue): Record<string, unknown> {
        if (node === null) return { type: "null" };
        if (typeof node === "boolean") return { type: "boolean" };
        if (typeof node === "number") return { type: Number.isInteger(node) ? "integer" : "number" };
        if (typeof node === "string") {
            if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(node)) return { type: "string", format: "date-time" };
            if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(node)) return { type: "string", format: "email" };
            if (/^https?:\/\//.test(node)) return { type: "string", format: "uri" };
            return { type: "string" };
        }
        if (Array.isArray(node)) {
            if (node.length === 0) return { type: "array", items: {} };
            return { type: "array", items: inferSchema(node[0]) };
        }
        const properties: Record<string, unknown> = {};
        const required: string[] = [];
        for (const [k, v] of Object.entries(node)) {
            properties[k] = inferSchema(v);
            required.push(k);
        }
        return { type: "object", properties, required };
    }

    const schema = {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        title: "GeneratedSchema",
        ...inferSchema(value),
    };
    return JSON.stringify(schema, null, 2);
}

export function convertJson(value: JsonValue, target: ConvertTarget): string {
    switch (target) {
        case "typescript":
            return jsonToTypeScript(value);
        case "yaml":
            return jsonToYaml(value);
        case "csv":
            return jsonToCsv(value);
        case "xml":
            return jsonToXml(value);
        case "schema":
            return jsonToSchema(value);
    }
}

/* ----------------------------- Sample Payloads ---------------------------- */

export const SAMPLE_JSONS = {
    api: `{
  "status": "success",
  "timestamp": "2026-12-14T16:30:00Z",
  "meta": {
    "page": 1,
    "perPage": 2,
    "total": 2
  },
  "users": [
    {
      "id": 101,
      "name": "Amina Patel",
      "email": "amina@example.com",
      "role": "admin",
      "active": true,
      "skills": ["TypeScript", "Next.js", "PostgreSQL"],
      "profile": {
        "website": "https://mypdf.site",
        "verified": true
      }
    },
    {
      "id": 102,
      "name": "Liam Chen",
      "email": "liam@example.com",
      "role": "developer",
      "active": false,
      "skills": ["Python", "Docker"],
      "profile": {
        "website": null,
        "verified": false
      }
    }
  ]
}`,
    broken: `{
  // Sample broken JSON with comments, single quotes & trailing comma
  appName: 'MyPDF Developer Toolkit',
  version: 2.0,
  enabled: True,
  features: [
    'Auto-Repair',
    'Tree Viewer',
    'TypeScript Export',
  ],
  owner: None,
}`,
} as const;
