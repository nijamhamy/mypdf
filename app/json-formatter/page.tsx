import Link from "next/link";
import { Braces } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import JsonFormatterClient from "./JsonFormatterClient";

const id = "json-formatter";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

const thCls = "border-b border-gray-200 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-900";
const tdCls = "border-b border-gray-100 px-3 py-2 align-top text-gray-800";

export default function JsonFormatterPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }}
            />

            <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
                <ol className="flex items-center gap-2">
                    <li>
                        <Link href="/" className="font-medium text-red-800 hover:underline">
                            Home
                        </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li aria-current="page" className="font-semibold text-gray-900">
                        JSON Formatter &amp; Developer Workbench
                    </li>
                </ol>
            </nav>

            <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
                <header className="mb-6 text-center">
                    <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                        <Braces className="size-7" aria-hidden="true" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        JSON Formatter, Validator &amp; Developer Workbench
                    </h1>
                    <p className="mx-auto mt-2.5 max-w-3xl leading-relaxed text-gray-600">
                        Beautify, minify, validate, auto-repair, diff, query with JSONPath, explore in a collapsible tree,
                        and convert JSON to TypeScript interfaces, YAML, CSV, XML, or JSON Schema — 100% locally in your browser.
                    </p>
                </header>

                <JsonFormatterClient />
            </div>

            <article className="mx-auto mt-8 max-w-6xl space-y-8 rounded-2xl border border-gray-100 bg-white p-6 text-gray-800 shadow-sm sm:p-10">
                <section>
                    <h2 className="text-2xl font-bold text-gray-900">How to format, validate, and debug JSON files</h2>
                    <p className="mt-3 leading-relaxed">
                        Paste any raw API response, configuration file, or log payload into the editor, or drag and drop a{" "}
                        <code>.json</code>, <code>.geojson</code>, or <code>.txt</code> file. The validator checks syntax
                        instantly as you type, pinpointing the exact line and column of any syntax error with a code pointer.
                    </p>
                    <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed">
                        <li>
                            <strong>Beautify or Minify:</strong> Pick 2 spaces, 4 spaces, Tab, or Minify to format payloads for
                            code reviews, documentation, or compact production transfer.
                        </li>
                        <li>
                            <strong>Auto-Fix Broken JSON:</strong> Click <em>Auto-Fix JSON</em> to strip <code>{"//"}</code> or{" "}
                            <code>{"/* */"}</code> comments, remove trailing commas, convert single quotes to double quotes, quote
                            unquoted keys, and fix Python/JS literals like <code>True</code>, <code>False</code>,{" "}
                            <code>None</code>, and <code>undefined</code>.
                        </li>
                        <li>
                            <strong>Explore &amp; Query:</strong> Switch to <em>Tree Explorer</em> to search deeply nested objects
                            and copy exact JSONPaths (for example <code>$.users[0].profile.verified</code>), or filter live with
                            JSONPath expressions like <code>$.users[*].email</code>.
                        </li>
                        <li>
                            <strong>Convert &amp; Diff:</strong> Generate ready-to-use TypeScript interfaces, YAML configs,
                            Excel-friendly CSV tables, XML, or Draft 2020-12 JSON Schema, or compare two API responses side by
                            side in the <em>JSON Diff</em> tab.
                        </li>
                    </ol>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Developer workbench features reference</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[540px] border-collapse text-sm">
                            <thead>
                                <tr>
                                    <th className={thCls}>Tool / Mode</th>
                                    <th className={thCls}>What it does</th>
                                    <th className={thCls}>Best used for</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className={tdCls}><strong>Format &amp; Validate</strong></td>
                                    <td className={tdCls}>Pretty-prints with 2/4 spaces or tabs, minifies, sorts keys A–Z/Z–A, strips nulls, and escapes/unescapes strings.</td>
                                    <td className={tdCls}>Inspecting REST/GraphQL payloads, cleaning config files, and preparing env strings.</td>
                                </tr>
                                <tr>
                                    <td className={tdCls}><strong>Smart Auto-Fix</strong></td>
                                    <td className={tdCls}>Repairs comments, trailing commas, single quotes, unquoted keys, and Python/JS booleans or nulls.</td>
                                    <td className={tdCls}>Cleaning JSON5/JSONC configs, JS object literals, or Python dicts copied from logs.</td>
                                </tr>
                                <tr>
                                    <td className={tdCls}><strong>Tree Explorer</strong></td>
                                    <td className={tdCls}>Interactive collapsible tree with instant search, type coloring, and 1-click JSONPath &amp; value copy.</td>
                                    <td className={tdCls}>Navigating deep nested payloads without losing your place.</td>
                                </tr>
                                <tr>
                                    <td className={tdCls}><strong>JSONPath Query</strong></td>
                                    <td className={tdCls}>Extracts matching subsets using dot notation, array indices, and wildcards (<code>[*]</code>).</td>
                                    <td className={tdCls}>Pulling a list of IDs, emails, or nested fields from large API responses.</td>
                                </tr>
                                <tr>
                                    <td className={tdCls}><strong>Convert Tab</strong></td>
                                    <td className={tdCls}>Transforms valid JSON into TypeScript interfaces, YAML, flattened CSV, XML, or JSON Schema.</td>
                                    <td className={tdCls}>Scaffolding frontend types, Kubernetes/CI configs, spreadsheets, and API contracts.</td>
                                </tr>
                                <tr>
                                    <td className={tdCls}><strong>JSON Diff</strong></td>
                                    <td className={tdCls}>Recursively compares two JSON documents and lists added, removed, and modified paths.</td>
                                    <td className={tdCls}>Debugging staging vs. production API responses or verifying schema migrations.</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Privacy for API keys, tokens, and internal payloads</h2>
                    <p className="mt-3 leading-relaxed">
                        Developers frequently inspect JSON containing authentication headers, customer records, webhook events,
                        or internal configuration. Every parser, converter, diff engine, and tree renderer on this page runs
                        entirely inside your browser using local memory. Your JSON is never uploaded to a remote server or stored
                        in any database.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-gray-900">Frequently asked questions</h2>
                    <div className="mt-4 space-y-3">
                        {faqs.map(({ q, a }) => (
                            <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                                <summary className="cursor-pointer font-semibold text-gray-900">{q}</summary>
                                <p className="mt-2 leading-relaxed text-gray-800">{a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <nav aria-label="Related tools" className="flex flex-wrap gap-4 border-t border-gray-200 pt-4 font-semibold text-red-800">
                    <Link className="underline" href="/qr-code-generator">QR Code Generator</Link>
                    <Link className="underline" href="/ocr-pdf-image">OCR PDF &amp; Image to Text</Link>
                    <Link className="underline" href="/pdf-converter">Browse all tools</Link>
                </nav>
            </article>
        </main>
    );
}
