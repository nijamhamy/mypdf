import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import ToolSeoContent from "@/components/ToolSeoContent";
import PdfStudyCardsClient from "./PdfStudyCardsClient";

const id = "pdf-study-cards";
export const metadata = toolMetadata(id);

export default function PdfStudyCardsPage() {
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
            PDF to Study Flashcards &amp; Anki Exporter
          </li>
        </ol>
      </nav>

      <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
        <header className="mb-6 text-center">
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-purple-50 text-purple-700">
            <GraduationCap className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            PDF to Study Flashcards, Anki &amp; Quizlet Deck Generator
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl leading-relaxed text-gray-600">
            Turn lecture slides, textbooks, and exam study PDFs into interactive flip flashcards, ready-to-import Anki
            &amp; Quizlet decks, and printable cut-out A4 study cards — 100% free and locally in your browser with no
            AI paywalls or signup.
          </p>
        </header>

        <PdfStudyCardsClient />
      </div>

      <ToolSeoContent
        id={id}
        steps={[
          "Drop any digital lecture PDF, textbook chapter, or study guide into the local drop zone.",
          "Choose which card patterns to extract (Definitions, Heading Concepts, Q&A Pairs, or Fill-in-the-Blank Cloze) and your max card count.",
          "Practice immediately in Flip Study Mode (click or press Space to flip, mark Got It / Review Again, or Shuffle), or switch to Edit All Cards to customize.",
          "Download an Anki-ready .txt/.tsv deck, copy straight into Quizlet, export JSON, or print 8-per-page Cut-Out A4 Study Cards PDF.",
        ]}
      />
    </main>
  );
}
