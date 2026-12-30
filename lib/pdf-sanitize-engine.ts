import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFStream,
  PDFString,
  PDFHexString,
} from "pdf-lib";

export interface PdfMetadataSnapshot {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string;
  modificationDate: string;
  hasXmpMetadata: boolean;
}

export interface PdfPrivacyAudit {
  pageCount: number;
  fileSizeBytes: number;
  metadata: PdfMetadataSnapshot;
  metadataFieldCount: number;
  commentAnnotationCount: number;
  linkAnnotationCount: number;
  externalUrls: string[];
  javascriptTriggers: number;
  formFieldCount: number;
  embeddedFileCount: number;
  riskScore: number; // 0 (clean) .. 100 (high leak risk)
  riskLevel: "Clean" | "Low Risk" | "Medium Risk" | "High Risk";
  findings: Array<{ severity: "high" | "medium" | "low"; title: string; detail: string }>;
}

export interface SanitizeOptions {
  wipeMetadata: boolean;
  wipeXmp: boolean;
  removeComments: boolean;
  removeLinks: boolean;
  removeJavaScript: boolean;
  flattenForms: boolean;
  removeEmbeddedFiles: boolean;
  customTitle: string;
  customAuthor: string;
}

export const DEFAULT_SANITIZE_OPTIONS: SanitizeOptions = {
  wipeMetadata: true,
  wipeXmp: true,
  removeComments: true,
  removeLinks: false,
  removeJavaScript: true,
  flattenForms: false,
  removeEmbeddedFiles: true,
  customTitle: "",
  customAuthor: "",
};

function decodePdfTextObj(obj: unknown): string {
  if (obj instanceof PDFString) return obj.decodeText();
  if (obj instanceof PDFHexString) return obj.decodeText();
  return "";
}

function safeDateStr(d: Date | undefined): string {
  if (!d || Number.isNaN(d.getTime())) return "";
  try {
    return d.toISOString().replace("T", " ").slice(0, 19) + " UTC";
  } catch {
    return "";
  }
}

export async function auditPdfPrivacy(buffer: ArrayBuffer): Promise<PdfPrivacyAudit> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const pages = doc.getPages();

  const metadata: PdfMetadataSnapshot = {
    title: doc.getTitle() ?? "",
    author: doc.getAuthor() ?? "",
    subject: doc.getSubject() ?? "",
    keywords: doc.getKeywords() ?? "",
    creator: doc.getCreator() ?? "",
    producer: doc.getProducer() ?? "",
    creationDate: safeDateStr(doc.getCreationDate()),
    modificationDate: safeDateStr(doc.getModificationDate()),
    hasXmpMetadata: Boolean(doc.catalog.get(PDFName.of("Metadata"))),
  };

  const metadataFields = [
    metadata.title,
    metadata.author,
    metadata.subject,
    metadata.keywords,
    metadata.creator,
    metadata.producer,
    metadata.creationDate,
    metadata.modificationDate,
  ].filter((v) => v.trim().length > 0);
  const metadataFieldCount = metadataFields.length + (metadata.hasXmpMetadata ? 1 : 0);

  let commentAnnotationCount = 0;
  let linkAnnotationCount = 0;
  let javascriptTriggers = 0;
  const urlSet = new Set<string>();

  // Check catalog-level OpenAction / AA / Names->JavaScript / EmbeddedFiles
  if (doc.catalog.get(PDFName.of("OpenAction"))) javascriptTriggers++;
  if (doc.catalog.get(PDFName.of("AA"))) javascriptTriggers++;

  let embeddedFileCount = 0;
  const namesObj = doc.catalog.lookup(PDFName.of("Names"));
  if (namesObj instanceof PDFDict) {
    if (namesObj.get(PDFName.of("JavaScript"))) javascriptTriggers++;
    const ef = namesObj.lookup(PDFName.of("EmbeddedFiles"));
    if (ef instanceof PDFDict) {
      const namesArr = ef.lookup(PDFName.of("Names"));
      if (namesArr instanceof PDFArray) {
        embeddedFileCount = Math.floor(namesArr.size() / 2);
      } else {
        embeddedFileCount = 1;
      }
    }
  }

  // Scan page annotations & actions
  for (const page of pages) {
    if (page.node.get(PDFName.of("AA"))) javascriptTriggers++;
    const annots = page.node.lookup(PDFName.of("Annots"));
    if (!(annots instanceof PDFArray)) continue;

    for (let i = 0; i < annots.size(); i++) {
      const annot = annots.lookup(i);
      if (!(annot instanceof PDFDict)) continue;
      const subtype = annot.get(PDFName.of("Subtype"))?.toString() ?? "";

      if (subtype === "/Link") {
        linkAnnotationCount++;
        const action = annot.lookup(PDFName.of("A"));
        if (action instanceof PDFDict) {
          const uriObj = action.lookup(PDFName.of("URI"));
          const uri = decodePdfTextObj(uriObj);
          if (uri) urlSet.add(uri);
          const sType = action.get(PDFName.of("S"))?.toString() ?? "";
          if (sType === "/JavaScript") javascriptTriggers++;
        }
      } else if (
        subtype === "/Text" ||
        subtype === "/FreeText" ||
        subtype === "/Highlight" ||
        subtype === "/Underline" ||
        subtype === "/Squiggly" ||
        subtype === "/StrikeOut" ||
        subtype === "/Stamp" ||
        subtype === "/Popup" ||
        subtype === "/Caret" ||
        subtype === "/Ink"
      ) {
        commentAnnotationCount++;
      } else if (subtype === "/FileAttachment") {
        embeddedFileCount++;
      }

      if (annot.get(PDFName.of("AA"))) javascriptTriggers++;
    }
  }

  // Scan AcroForm fields
  let formFieldCount = 0;
  try {
    formFieldCount = doc.getForm().getFields().length;
  } catch {
    formFieldCount = 0;
  }

  // Compute Privacy Risk Score (0..100)
  const findings: PdfPrivacyAudit["findings"] = [];
  let score = 0;

  if (javascriptTriggers > 0) {
    score += 35;
    findings.push({
      severity: "high",
      title: `${javascriptTriggers} JavaScript / Auto-Action trigger(s) detected`,
      detail: "Embedded scripts or OpenAction triggers can execute automatically or track opens.",
    });
  }
  if (embeddedFileCount > 0) {
    score += 20;
    findings.push({
      severity: "high",
      title: `${embeddedFileCount} hidden embedded file attachment(s)`,
      detail: "Hidden attached files travel silently inside the PDF container.",
    });
  }
  if (metadata.author || metadata.creator || metadata.producer) {
    score += 20;
    findings.push({
      severity: "medium",
      title: "Author / Software fingerprint exposed in metadata",
      detail: [
        metadata.author && `Author: ${metadata.author}`,
        metadata.creator && `App: ${metadata.creator}`,
        metadata.producer && `Producer: ${metadata.producer}`,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }
  if (metadata.hasXmpMetadata) {
    score += 12;
    findings.push({
      severity: "medium",
      title: "Hidden XMP XML metadata packet present",
      detail: "XMP streams often store edit history, document IDs, and software versions.",
    });
  }
  if (commentAnnotationCount > 0) {
    score += 18;
    findings.push({
      severity: "medium",
      title: `${commentAnnotationCount} hidden comment / review annotation(s)`,
      detail: "Review notes, highlights, and author timestamps can leak internal discussions.",
    });
  }
  if (formFieldCount > 0) {
    score += 10;
    findings.push({
      severity: "low",
      title: `${formFieldCount} editable AcroForm field(s)`,
      detail: "Interactive form fields remain editable unless flattened.",
    });
  }
  if (linkAnnotationCount > 0) {
    score += 5;
    findings.push({
      severity: "low",
      title: `${linkAnnotationCount} clickable hyperlink(s) (${urlSet.size} external URLs)`,
      detail: "External URLs can include tracking parameters (UTM, referral IDs).",
    });
  }

  score = Math.min(100, score);
  const riskLevel: PdfPrivacyAudit["riskLevel"] =
    score === 0 ? "Clean" : score <= 25 ? "Low Risk" : score <= 55 ? "Medium Risk" : "High Risk";

  return {
    pageCount: pages.length,
    fileSizeBytes: buffer.byteLength,
    metadata,
    metadataFieldCount,
    commentAnnotationCount,
    linkAnnotationCount,
    externalUrls: Array.from(urlSet).slice(0, 40),
    javascriptTriggers,
    formFieldCount,
    embeddedFileCount,
    riskScore: score,
    riskLevel,
    findings,
  };
}

export async function sanitizePdfBuffer(
  buffer: ArrayBuffer,
  options: SanitizeOptions
): Promise<{ cleanBytes: Uint8Array; afterAudit: PdfPrivacyAudit }> {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });

  // 1. Wipe Info Dictionary Metadata
  if (options.wipeMetadata) {
    doc.setTitle(options.customTitle.trim());
    doc.setAuthor(options.customAuthor.trim());
    doc.setSubject("");
    doc.setKeywords([]);
    doc.setCreator("");
    doc.setProducer("");
    // Overwrite dates to Unix epoch so real creation/modification timestamps are erased
    const epoch = new Date(0);
    doc.setCreationDate(epoch);
    doc.setModificationDate(epoch);
  }

  // 2. Strip XMP XML Metadata stream from Catalog
  if (options.wipeXmp) {
    doc.catalog.delete(PDFName.of("Metadata"));
  }

  // 3. Remove JavaScript, OpenAction, AA, and optionally EmbeddedFiles from Catalog
  if (options.removeJavaScript) {
    doc.catalog.delete(PDFName.of("OpenAction"));
    doc.catalog.delete(PDFName.of("AA"));
  }

  const namesObj = doc.catalog.lookup(PDFName.of("Names"));
  if (namesObj instanceof PDFDict) {
    if (options.removeJavaScript) namesObj.delete(PDFName.of("JavaScript"));
    if (options.removeEmbeddedFiles) namesObj.delete(PDFName.of("EmbeddedFiles"));
  }

  // 4. Flatten AcroForms if requested
  if (options.flattenForms) {
    try {
      doc.getForm().flatten();
    } catch {
      // ignore if no form or unsupported appearance
    }
  }

  // 5. Scrub Page-level Annotations, Comments, Links, JS & FileAttachments
  const commentTypes = new Set([
    "/Text",
    "/FreeText",
    "/Highlight",
    "/Underline",
    "/Squiggly",
    "/StrikeOut",
    "/Stamp",
    "/Popup",
    "/Caret",
    "/Ink",
  ]);

  for (const page of doc.getPages()) {
    if (options.removeJavaScript) {
      page.node.delete(PDFName.of("AA"));
    }
    if (options.wipeXmp) {
      page.node.delete(PDFName.of("Metadata"));
    }

    const annots = page.node.lookup(PDFName.of("Annots"));
    if (!(annots instanceof PDFArray)) continue;

    const kept: ReturnType<PDFArray["get"]>[] = [];
    for (let i = 0; i < annots.size(); i++) {
      const ref = annots.get(i);
      const annot = annots.lookup(i);
      if (!(annot instanceof PDFDict)) {
        kept.push(ref);
        continue;
      }

      const subtype = annot.get(PDFName.of("Subtype"))?.toString() ?? "";
      if (options.removeComments && commentTypes.has(subtype)) continue;
      if (options.removeLinks && subtype === "/Link") continue;
      if (options.removeEmbeddedFiles && subtype === "/FileAttachment") continue;

      if (options.removeJavaScript) {
        annot.delete(PDFName.of("AA"));
        const action = annot.lookup(PDFName.of("A"));
        if (action instanceof PDFDict && action.get(PDFName.of("S"))?.toString() === "/JavaScript") {
          annot.delete(PDFName.of("A"));
        }
      }
      kept.push(ref);
    }

    if (kept.length === 0) {
      page.node.delete(PDFName.of("Annots"));
    } else if (kept.length !== annots.size()) {
      const newArr = doc.context.obj(kept);
      page.node.set(PDFName.of("Annots"), newArr);
    }
  }

  // Also strip any orphan XMP Metadata streams if wipeXmp is enabled
  if (options.wipeXmp) {
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      if (obj instanceof PDFStream) {
        const typeName = obj.dict.get(PDFName.of("Type"))?.toString();
        if (typeName === "/Metadata") {
          obj.dict.delete(PDFName.of("Subtype"));
        }
      }
    }
  }

  const cleanBytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false });
  const copyBuf = cleanBytes.buffer.slice(
    cleanBytes.byteOffset,
    cleanBytes.byteOffset + cleanBytes.byteLength
  ) as ArrayBuffer;
  const afterAudit = await auditPdfPrivacy(copyBuf);
  return { cleanBytes, afterAudit };
}

export function buildAuditReportText(
  filename: string,
  before: PdfPrivacyAudit,
  after?: PdfPrivacyAudit
): string {
  const lines = [
    `MYPDF.SITE — FORENSIC PDF PRIVACY AUDIT REPORT`,
    `==============================================`,
    `File: ${filename}`,
    `Pages: ${before.pageCount}`,
    `Generated: ${new Date().toISOString()}`,
    `Processing: 100% Local In-Browser (Zero Server Uploads)`,
    ``,
    `BEFORE SANITIZATION`,
    `-------------------`,
    `Privacy Risk Score: ${before.riskScore}/100 (${before.riskLevel})`,
    `Metadata Fields Exposed: ${before.metadataFieldCount}`,
    `  Author: ${before.metadata.author || "(none)"}`,
    `  Creator App: ${before.metadata.creator || "(none)"}`,
    `  Producer: ${before.metadata.producer || "(none)"}`,
    `  Created: ${before.metadata.creationDate || "(none)"}`,
    `  Modified: ${before.metadata.modificationDate || "(none)"}`,
    `  Hidden XMP Stream: ${before.metadata.hasXmpMetadata ? "YES" : "No"}`,
    `Comments / Annotations: ${before.commentAnnotationCount}`,
    `Clickable Links: ${before.linkAnnotationCount}`,
    `JavaScript / Auto-Actions: ${before.javascriptTriggers}`,
    `Interactive Form Fields: ${before.formFieldCount}`,
    `Embedded Attachments: ${before.embeddedFileCount}`,
  ];

  if (after) {
    lines.push(
      ``,
      `AFTER SANITIZATION`,
      `------------------`,
      `Privacy Risk Score: ${after.riskScore}/100 (${after.riskLevel})`,
      `Metadata Fields Remaining: ${after.metadataFieldCount}`,
      `Comments / Annotations Remaining: ${after.commentAnnotationCount}`,
      `JavaScript / Auto-Actions Remaining: ${after.javascriptTriggers}`,
      `Embedded Attachments Remaining: ${after.embeddedFileCount}`
    );
  }

  return lines.join("\n");
}
