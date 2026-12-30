"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  GraduationCap,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Shuffle,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  DEFAULT_FLASHCARD_OPTIONS,
  FlashcardExtractOptions,
  StudyCard,
  buildAnkiTsv,
  buildPrintableFlashcardsPdf,
  buildQuizletText,
  cardUid,
  extractFlashcardsFromPdf,
} from "@/lib/pdf-flashcards-engine";

type ViewMode = "study" | "edit";

export default function PdfStudyCardsClient() {
  const [fileName, setFileName] = useState("");
  const [fileBuffer, setFileBuffer] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [isLikelyScanned, setIsLikelyScanned] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [options, setOptions] = useState<FlashcardExtractOptions>(DEFAULT_FLASHCARD_OPTIONS);
  const [cards, setCards] = useState<StudyCard[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Study mode state
  const [viewMode, setViewMode] = useState<ViewMode>("study");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [copiedQuizlet, setCopiedQuizlet] = useState(false);

  const runExtract = useCallback(async (buf: ArrayBuffer, opts: FlashcardExtractOptions) => {
    setBusy(true);
    setProgress(5);
    setError(null);
    try {
      const res = await extractFlashcardsFromPdf(buf.slice(0), opts, (pct) => setProgress(pct));
      setPageCount(res.pageCount);
      setCards(res.cards);
      setIsLikelyScanned(res.isLikelyScanned);
      setCurrentIdx(0);
      setFlipped(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not extract flashcards from this PDF.");
    } finally {
      setBusy(false);
    }
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        setError("Please select a valid PDF file.");
        return;
      }
      setFileName(file.name.replace(/\.pdf$/i, "") || "study-deck");
      const buf = await file.arrayBuffer();
      setFileBuffer(buf);
      await runExtract(buf, options);
    },
    [options, runExtract]
  );

  const safeIdx = cards.length > 0 ? Math.min(currentIdx, cards.length - 1) : 0;
  const activeCard = cards[safeIdx] ?? null;

  const masteredCount = useMemo(() => cards.filter((c) => c.mastered).length, [cards]);
  const masteryPct = cards.length > 0 ? Math.round((masteredCount / cards.length) * 100) : 0;

  const handleShuffle = () => {
    setCards((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setCurrentIdx(0);
    setFlipped(false);
  };

  const toggleMastered = (id: string, value: boolean) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, mastered: value } : c)));
    if (safeIdx < cards.length - 1) {
      setCurrentIdx(safeIdx + 1);
      setFlipped(false);
    }
  };

  const addCustomCard = () => {
    const next: StudyCard = {
      id: cardUid(),
      front: "New Question / Term",
      back: "Write the answer or definition here...",
      page: 1,
      type: "definition",
    };
    setCards((prev) => [next, ...prev]);
    setViewMode("edit");
  };

  const updateCard = (id: string, patch: Partial<StudyCard>) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const deleteCard = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleDownloadAnki = () => {
    if (cards.length === 0) return;
    const tsv = buildAnkiTsv(cards, fileName.replace(/[^a-zA-Z0-9_-]/g, "_") || "study");
    const blob = new Blob(["\uFEFF" + tsv], { type: "text/tab-separated-values;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}-anki-deck.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyQuizlet = async () => {
    if (cards.length === 0) return;
    try {
      await navigator.clipboard.writeText(buildQuizletText(cards));
      setCopiedQuizlet(true);
      setTimeout(() => setCopiedQuizlet(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleDownloadPrintablePdf = async () => {
    if (cards.length === 0) return;
    setPrinting(true);
    try {
      const bytes = await buildPrintableFlashcardsPdf(cards, fileName || "Study Flashcards");
      const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileName}-printable-flashcards.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setPrinting(false);
    }
  };

  const handleDownloadJson = () => {
    if (cards.length === 0) return;
    const blob = new Blob([JSON.stringify(cards, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}-flashcards.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {/* Privacy Banner */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-semibold text-purple-950">
        <ShieldCheck className="size-4 shrink-0 text-purple-700" />
        <span>
          100% Free &amp; Local Study Engine: No AI subscription, no login, no server uploads — works on textbooks, notes &amp; slides.
        </span>
      </div>

      {/* Native <label> Upload Drop Zone */}
      <label
        htmlFor="pdf-study-cards-file-input"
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
            ? "border-purple-500 bg-purple-50"
            : "border-gray-300 bg-gray-50/70 hover:border-purple-400 hover:bg-purple-50/40"
        }`}
      >
        <input
          id="pdf-study-cards-file-input"
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
        <div className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
          <UploadCloud className="size-6" />
        </div>
        <p className="text-base font-bold text-gray-900">
          {fileName
            ? `Loaded: ${fileName}.pdf (${pageCount} pages) — Click or drop another PDF`
            : "Click or Drop Lecture Notes, Textbook Chapter, or Exam PDF"}
        </p>
        <p className="mt-1 text-xs text-gray-600 sm:text-sm">
          Extracts definitions, Q&amp;A, concepts &amp; cloze blanks into Anki, Quizlet, and Printable Cut-Out Flashcards PDF
        </p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-purple-700 px-4 py-2 text-xs font-extrabold text-white shadow-sm">
          <UploadCloud className="size-4" />
          Choose Study PDF
        </span>
      </label>

      {/* Extraction Settings Bar */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-gray-700">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={options.includeDefinitions}
                onChange={(e) => setOptions((p) => ({ ...p, includeDefinitions: e.target.checked }))}
                className="size-4 accent-purple-600"
              />
              Definitions
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={options.includeHeadings}
                onChange={(e) => setOptions((p) => ({ ...p, includeHeadings: e.target.checked }))}
                className="size-4 accent-purple-600"
              />
              Heading Concepts
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={options.includeQa}
                onChange={(e) => setOptions((p) => ({ ...p, includeQa: e.target.checked }))}
                className="size-4 accent-purple-600"
              />
              Q&amp;A Pairs
            </label>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={options.includeCloze}
                onChange={(e) => setOptions((p) => ({ ...p, includeCloze: e.target.checked }))}
                className="size-4 accent-purple-600"
              />
              Fill-in-the-Blank (Cloze)
            </label>
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
              Max Cards:
              <select
                value={options.maxCards}
                onChange={(e) => setOptions((p) => ({ ...p, maxCards: Number(e.target.value) }))}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-bold text-gray-900"
              >
                <option value={25}>25</option>
                <option value={60}>60</option>
                <option value={100}>100</option>
                <option value={150}>150</option>
              </select>
            </label>
            {fileBuffer && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void runExtract(fileBuffer, options)}
                className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-800"
              >
                <RefreshCw className="size-3.5" />
                Regenerate
              </button>
            )}
          </div>
        </div>
      </div>

      {busy && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 py-6 text-sm font-bold text-purple-900">
          <Loader2 className="size-5 animate-spin text-purple-700" />
          Analyzing PDF notes &amp; generating study cards ({progress}%)...
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
          {error}
        </div>
      )}

      {isLikelyScanned && !busy && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 sm:text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">This PDF looks like a scanned image without selectable text.</p>
            <p className="mt-1">
              Run it through our free{" "}
              <Link href="/ocr-pdf-image" className="font-bold underline">
                OCR PDF &amp; Image Extractor
              </Link>{" "}
              first to turn it into a searchable PDF, then generate flashcards here!
            </p>
          </div>
        </div>
      )}

      {/* Study Deck Workspace */}
      {cards.length > 0 && !busy && (
        <div className="space-y-5">
          {/* Export & Mode Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-200 bg-purple-50/70 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadAnki}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-purple-800"
              >
                <Download className="size-4" />
                Export Anki Deck (.txt)
              </button>
              <button
                type="button"
                onClick={() => void handleCopyQuizlet()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-300 bg-white px-3 py-2 text-xs font-bold text-purple-900 hover:bg-purple-100"
              >
                {copiedQuizlet ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                {copiedQuizlet ? "Copied for Quizlet!" : "Copy for Quizlet"}
              </button>
              <button
                type="button"
                disabled={printing}
                onClick={() => void handleDownloadPrintablePdf()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-800 hover:bg-gray-100"
              >
                {printing ? <Loader2 className="size-3.5 animate-spin" /> : <Printer className="size-3.5" />}
                Printable Cut-Out PDF
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-800 hover:bg-gray-100"
              >
                JSON
              </button>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode("study")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  viewMode === "study" ? "bg-purple-700 text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <GraduationCap className="size-3.5" />
                Flip Study ({cards.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode("edit")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  viewMode === "edit" ? "bg-purple-700 text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <Edit3 className="size-3.5" />
                Edit All Cards
              </button>
            </div>
          </div>

          {/* MODE 1: INTERACTIVE FLIP-CARD STUDY MODE */}
          {viewMode === "study" && activeCard && (
            <div className="mx-auto max-w-2xl space-y-4">
              {/* Mastery Progress */}
              <div className="flex items-center justify-between text-xs font-bold text-gray-600">
                <span>
                  Card {safeIdx + 1} of {cards.length} · Page {activeCard.page} ·{" "}
                  <span className="uppercase text-purple-700">{activeCard.type}</span>
                </span>
                <span className="text-emerald-700">
                  Mastered: {masteredCount}/{cards.length} ({masteryPct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full bg-emerald-600 transition-all"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>

              {/* Flip Card */}
              <div
                onClick={() => setFlipped((f) => !f)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                className={`flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-3xl border-2 p-8 text-center shadow-md transition ${
                  flipped
                    ? "border-emerald-300 bg-emerald-50/70"
                    : "border-purple-200 bg-white hover:border-purple-400"
                }`}
              >
                <span
                  className={`mb-4 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
                    flipped ? "bg-emerald-200 text-emerald-900" : "bg-purple-100 text-purple-800"
                  }`}
                >
                  {flipped ? "Answer (Back)" : "Question / Term (Front)"}
                </span>
                <p className="max-w-xl text-base font-bold leading-relaxed text-gray-900 sm:text-xl">
                  {flipped ? activeCard.back : activeCard.front}
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500">
                  <RotateCw className="size-3.5" />
                  Click card (or press Space) to flip
                </span>
              </div>

              {/* Study Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeIdx === 0}
                    onClick={() => {
                      setCurrentIdx(Math.max(0, safeIdx - 1));
                      setFlipped(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-800 hover:bg-gray-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="size-4" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={safeIdx >= cards.length - 1}
                    onClick={() => {
                      setCurrentIdx(Math.min(cards.length - 1, safeIdx + 1));
                      setFlipped(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-800 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Next <ChevronRight className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleShuffle}
                    className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
                  >
                    <Shuffle className="size-3.5" /> Shuffle
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleMastered(activeCard.id, false)}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    Review Again
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMastered(activeCard.id, true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="size-4" /> Got It!
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MODE 2: FULL DECK EDITOR */}
          {viewMode === "edit" && (
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                  <BookOpen className="size-4 text-purple-700" />
                  Edit Flashcards ({cards.length})
                </h2>
                <button
                  type="button"
                  onClick={addCustomCard}
                  className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-800"
                >
                  <Plus className="size-3.5" /> Add Card
                </button>
              </div>

              <div className="max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
                {cards.map((card, i) => (
                  <div
                    key={card.id}
                    className="grid gap-2 rounded-xl border border-gray-200 bg-gray-50/70 p-3 sm:grid-cols-[1fr_1.3fr_auto]"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-purple-700">
                        #{i + 1} Front (Pg {card.page})
                      </span>
                      <textarea
                        rows={2}
                        value={card.front}
                        onChange={(e) => updateCard(card.id, { front: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-gray-300 bg-white p-2 text-xs font-semibold text-gray-900"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-emerald-700">
                        Answer (Back)
                      </span>
                      <textarea
                        rows={2}
                        value={card.back}
                        onChange={(e) => updateCard(card.id, { back: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-gray-300 bg-white p-2 text-xs text-gray-900"
                      />
                    </div>
                    <div className="flex items-start justify-end">
                      <button
                        type="button"
                        title="Delete card"
                        onClick={() => deleteCard(card.id)}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
