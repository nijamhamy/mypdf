"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  Link2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import {
  DEFAULT_SANITIZE_OPTIONS,
  PdfPrivacyAudit,
  SanitizeOptions,
  auditPdfPrivacy,
  buildAuditReportText,
  sanitizePdfBuffer,
} from "@/lib/pdf-sanitize-engine";
import { formatBytes } from "@/lib/pdf-utils";

const PRESETS: Array<{ id: string; label: string; desc: string; options: SanitizeOptions }> = [
  {
    id: "max-stealth",
    label: "Maximum Stealth",
    desc: "Scrub metadata, XMP, comments, links, scripts, forms & attachments",
    options: {
      wipeMetadata: true,
      wipeXmp: true,
      removeComments: true,
      removeLinks: true,
      removeJavaScript: true,
      flattenForms: true,
      removeEmbeddedFiles: true,
      customTitle: "",
      customAuthor: "",
    },
  },
  {
    id: "resume-job",
    label: "Resume / HR Safe",
    desc: "Keep clickable portfolio links; wipe author, software, dates & comments",
    options: {
      wipeMetadata: true,
      wipeXmp: true,
      removeComments: true,
      removeLinks: false,
      removeJavaScript: true,
      flattenForms: true,
      removeEmbeddedFiles: true,
      customTitle: "",
      customAuthor: "",
    },
  },
  {
    id: "legal-court",
    label: "Legal / Court Filing",
    desc: "Strip hidden metadata, comments, JS & embedded attachments",
    options: {
      wipeMetadata: true,
      wipeXmp: true,
      removeComments: true,
      removeLinks: false,
      removeJavaScript: true,
      flattenForms: false,
      removeEmbeddedFiles: true,
      customTitle: "",
      customAuthor: "",
    },
  },
];

function riskBadgeClass(level: PdfPrivacyAudit["riskLevel"]): string {
  if (level === "Clean") return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (level === "Low Risk") return "bg-sky-100 text-sky-800 border-sky-200";
  if (level === "Medium Risk") return "bg-amber-100 text-amber-900 border-amber-200";
  return "bg-red-100 text-red-800 border-red-200";
}

export default function SanitizePdfClient() {
  const [fileName, setFileName] = useState("");
  const [fileBuffer, setFileBuffer] = useState<ArrayBuffer | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [beforeAudit, setBeforeAudit] = useState<PdfPrivacyAudit | null>(null);
  const [afterAudit, setAfterAudit] = useState<PdfPrivacyAudit | null>(null);
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);
  const [cleanSize, setCleanSize] = useState<number>(0);
  const [options, setOptions] = useState<SanitizeOptions>(DEFAULT_SANITIZE_OPTIONS);

  useEffect(() => {
    return () => {
      if (cleanUrl) URL.revokeObjectURL(cleanUrl);
    };
  }, [cleanUrl]);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setError("Please select a valid PDF file.");
      return;
    }
    setBusy(true);
    setError(null);
    setAfterAudit(null);
    setCleanUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFileName(file.name);

    try {
      const buf = await file.arrayBuffer();
      setFileBuffer(buf);
      const audit = await auditPdfPrivacy(buf.slice(0));
      setBeforeAudit(audit);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not inspect this PDF file.");
      setBeforeAudit(null);
    } finally {
      setBusy(false);
    }
  }, []);

  const handleSanitize = useCallback(async () => {
    if (!fileBuffer) return;
    setScrubbing(true);
    setError(null);
    try {
      const { cleanBytes, afterAudit: after } = await sanitizePdfBuffer(fileBuffer.slice(0), options);
      const blob = new Blob([cleanBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setCleanUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setCleanSize(blob.size);
      setAfterAudit(after);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sanitize PDF.");
    } finally {
      setScrubbing(false);
    }
  }, [fileBuffer, options]);

  const handleDownloadReport = () => {
    if (!beforeAudit) return;
    const text = buildAuditReportText(fileName, beforeAudit, afterAudit ?? undefined);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName.replace(/\.pdf$/i, "")}-privacy-audit.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const cleanFilename = `${fileName.replace(/\.pdf$/i, "") || "document"}-sanitized.pdf`;

  return (
    <div className="space-y-6">
      {/* Privacy Guarantee */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-950">
        <ShieldCheck className="size-4 shrink-0 text-teal-700" />
        <span>
          Zero-Knowledge Local Scrubber: Forensic metadata inspection &amp; cleaning runs 100% offline inside your browser tab.
        </span>
      </div>

      {/* Native <label> Upload Drop Zone */}
      <label
        htmlFor="sanitize-pdf-file-input"
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
        className={`block cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          dragActive
            ? "border-teal-500 bg-teal-50"
            : "border-gray-300 bg-gray-50/70 hover:border-teal-400 hover:bg-teal-50/40"
        }`}
      >
        <input
          id="sanitize-pdf-file-input"
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
        <div className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
          <UploadCloud className="size-6" />
        </div>
        <p className="text-base font-bold text-gray-900">
          {fileName ? `Auditing: ${fileName} — Click or drop another PDF` : "Click or Drop a PDF to Run Free Forensic Privacy Audit"}
        </p>
        <p className="mt-1 text-xs text-gray-600 sm:text-sm">
          Instantly reveals hidden Author, Creator App, XMP edit history, comments, scripts, links &amp; attachments
        </p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-extrabold text-white shadow-sm">
          <UploadCloud className="size-4" />
          Select PDF to Audit
        </span>
      </label>

      {busy && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 py-6 text-sm font-bold text-teal-900">
          <Loader2 className="size-5 animate-spin text-teal-700" />
          Scanning PDF structure for hidden metadata, XMP, annotations &amp; scripts...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {error}
        </div>
      )}

      {/* Forensic Audit Dashboard + Scrubber Controls */}
      {beforeAudit && !busy && (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left: Forensic Findings & Metadata Table */}
          <div className="space-y-5">
            {/* Risk Score Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Forensic Privacy Risk Score
                  </p>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="text-3xl font-extrabold text-gray-900">
                      {beforeAudit.riskScore}
                      <span className="text-base font-semibold text-gray-400">/100</span>
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${riskBadgeClass(
                        beforeAudit.riskLevel
                      )}`}
                    >
                      {beforeAudit.riskLevel}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50"
                >
                  <FileText className="size-3.5" />
                  Export Audit (.txt)
                </button>
              </div>

              {/* Metrics Strip */}
              <div className="mt-4 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                {[
                  ["Metadata", beforeAudit.metadataFieldCount],
                  ["Comments", beforeAudit.commentAnnotationCount],
                  ["JS/Actions", beforeAudit.javascriptTriggers],
                  ["Links", beforeAudit.linkAnnotationCount],
                  ["Forms", beforeAudit.formFieldCount],
                  ["Files", beforeAudit.embeddedFileCount],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-xl border border-gray-100 bg-gray-50 p-2">
                    <p className="text-[10px] font-semibold text-gray-500">{label}</p>
                    <p
                      className={`text-sm font-extrabold ${
                        Number(val) > 0 ? "text-amber-700" : "text-emerald-700"
                      }`}
                    >
                      {val}
                    </p>
                  </div>
                ))}
              </div>

              {/* Findings List */}
              {beforeAudit.findings.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {beforeAudit.findings.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50/70 p-3 text-xs"
                    >
                      {f.severity === "high" ? (
                        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-600" />
                      ) : (
                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                      )}
                      <div>
                        <p className="font-bold text-gray-900">{f.title}</p>
                        <p className="mt-0.5 text-gray-600">{f.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="size-4 text-emerald-700" />
                  No obvious metadata or script leaks detected in this PDF!
                </div>
              )}
            </div>

            {/* Exposed Metadata Table */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-gray-900">Exposed Document Metadata</h2>
              <dl className="mt-3 divide-y divide-gray-100 text-xs">
                {[
                  ["Title", beforeAudit.metadata.title],
                  ["Author", beforeAudit.metadata.author],
                  ["Creator Software", beforeAudit.metadata.creator],
                  ["PDF Producer", beforeAudit.metadata.producer],
                  ["Subject", beforeAudit.metadata.subject],
                  ["Keywords", beforeAudit.metadata.keywords],
                  ["Created Date", beforeAudit.metadata.creationDate],
                  ["Modified Date", beforeAudit.metadata.modificationDate],
                  ["Hidden XMP XML Stream", beforeAudit.metadata.hasXmpMetadata ? "Present (Hidden XML)" : "None"],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[140px_1fr] gap-2 py-2">
                    <dt className="font-semibold text-gray-500">{k}</dt>
                    <dd className="break-all font-mono text-gray-900">{v || "—"}</dd>
                  </div>
                ))}
              </dl>

              {beforeAudit.externalUrls.length > 0 && (
                <div className="mt-4 border-t border-gray-100 pt-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-gray-800">
                    <Link2 className="size-3.5 text-teal-700" />
                    External URLs Found ({beforeAudit.externalUrls.length})
                  </p>
                  <ul className="mt-1.5 max-h-28 space-y-1 overflow-y-auto text-[11px] text-gray-600">
                    {beforeAudit.externalUrls.map((u) => (
                      <li key={u} className="truncate font-mono">
                        {u}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Right: Scrubber Presets & Controls */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
                <Sparkles className="size-4 text-teal-700" />
                1-Click Privacy Presets
              </h2>
              <div className="mt-3 space-y-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setOptions(p.options)}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-left transition hover:border-teal-400 hover:bg-teal-50/60"
                  >
                    <p className="text-xs font-extrabold text-gray-900">{p.label}</p>
                    <p className="mt-0.5 text-[11px] text-gray-600">{p.desc}</p>
                  </button>
                ))}
              </div>

              <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-gray-500">
                Custom Scrubbing Rules
              </h3>
              <div className="mt-2.5 space-y-2 text-xs font-semibold text-gray-800">
                {(
                  [
                    ["wipeMetadata", "Wipe Author, Creator, Producer, Dates & Keywords"],
                    ["wipeXmp", "Destroy Hidden XMP XML Metadata Streams"],
                    ["removeComments", "Remove All Comments, Sticky Notes & Highlights"],
                    ["removeJavaScript", "Strip Embedded JavaScript & Auto-Open Actions"],
                    ["removeEmbeddedFiles", "Delete Hidden Embedded File Attachments"],
                    ["flattenForms", "Flatten Editable Form Fields"],
                    ["removeLinks", "Remove All Clickable Hyperlinks (URLs)"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={options[key]}
                      onChange={(e) => setOptions((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="size-4 accent-teal-600"
                    />
                    {label}
                  </label>
                ))}
              </div>

              {options.wipeMetadata && (
                <div className="mt-4 grid gap-2 border-t border-gray-100 pt-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Optional Clean Title"
                    value={options.customTitle}
                    onChange={(e) => setOptions((p) => ({ ...p, customTitle: e.target.value }))}
                    className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900"
                  />
                  <input
                    type="text"
                    placeholder="Optional Clean Author"
                    value={options.customAuthor}
                    onChange={(e) => setOptions((p) => ({ ...p, customAuthor: e.target.value }))}
                    className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs text-gray-900"
                  />
                </div>
              )}

              <button
                type="button"
                disabled={scrubbing}
                onClick={() => void handleSanitize()}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50"
              >
                {scrubbing ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Scrubbing PDF Privacy Leaks...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="size-4" />
                    Sanitize &amp; Scrub PDF Now
                  </>
                )}
              </button>
            </div>

            {/* After-Sanitization Verification Result */}
            {afterAudit && cleanUrl && (
              <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 shadow-sm">
                <div className="flex items-center gap-2 text-emerald-900">
                  <FileCheck2 className="size-5 text-emerald-700" />
                  <h3 className="text-sm font-extrabold">PDF Forensically Sanitized!</h3>
                </div>
                <p className="mt-1.5 text-xs text-emerald-900">
                  Risk Score reduced from{" "}
                  <strong>{beforeAudit.riskScore}/100</strong> →{" "}
                  <strong className="text-emerald-700">
                    {afterAudit.riskScore}/100 ({afterAudit.riskLevel})
                  </strong>{" "}
                  · Size: {formatBytes(cleanSize)}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={cleanUrl}
                    download={cleanFilename}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-800 sm:text-sm"
                  >
                    <Download className="size-4" />
                    Download Clean PDF
                  </a>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="rounded-xl border border-emerald-300 bg-white px-3 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                  >
                    Audit Report
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
