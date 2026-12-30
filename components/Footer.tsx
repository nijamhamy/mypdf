import Link from "next/link";
import { CodeXml, FileText } from "lucide-react";
import { SITE } from "@/lib/site";

const groups = [
    {
        title: "Popular PDF Tools",
        links: [
            ["/pdf-converter", "All tools"], ["/merge-pdf", "Merge PDF"],
            ["/split-pdf", "Split PDF"], ["/compress-pdf", "Compress PDF"],
            ["/pdf-to-word", "PDF to Word"], ["/pdf-to-excel", "PDF to Excel"], ["/pdf-to-jpg", "PDF to JPG"],
            ["/jpg-to-pdf", "JPG to PDF"], ["/edit-pdf", "Edit PDF"],
            ["/sign-pdf", "Sign PDF"], ["/ocr-pdf-image", "OCR PDF"],
            ["/black-white-pdf", "Black & White PDF"], ["/dark-mode-pdf", "Dark Mode PDF"],
            ["/redact-pdf", "Redact PDF"], ["/sanitize-pdf", "Sanitize PDF"], ["/compare-pdf", "Compare PDF"],
            ["/crop-pdf", "Crop PDF"], ["/pdf-bookmarks", "PDF Bookmarks"], ["/booklet-nup-pdf", "Booklet / N-Up"],
            ["/markdown-to-pdf", "Markdown to PDF"], ["/json-formatter", "JSON Formatter"],
            ["/audio-converter", "Audio Converter"], ["/ai-prompt-studio", "AI Prompt & HD Photo"],
            ["/pdf-study-cards", "PDF Flashcards"],
        ],
    },
    {
        title: "Help & Guides",
        links: [
            ["/blogs", "Guides"], ["/features", "Features"], ["/faq", "FAQ"],
            ["/contact", "Contact"], ["/feedback", "Feedback"],
        ],
    },
    {
        title: "Project",
        links: [["/about", "About MyPDF"], ["/support-project", "Support"]],
    },
] as const;

const legalLinks = [
    ["/privacy", "Privacy"], ["/terms", "Terms"],
    ["/disclaimer", "Disclaimer"], ["/privacy#ad-choices", "Advertising choices"],
] as const;

const linkClass = "inline-block py-1 text-slate-300 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-300";

export default function Footer() {
    return (
        <footer className="border-t border-slate-800 bg-[#19151b] text-slate-300">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid gap-6 py-7 lg:grid-cols-[.85fr_1.5fr] lg:items-start lg:gap-10">
                    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 lg:items-start">
                        <div>
                            <Link href="/" className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-white underline-offset-4 hover:underline">
                                <span className="grid size-8 place-items-center rounded-lg bg-red-700 text-white"><FileText size={17} aria-hidden="true" /></span>
                                {SITE.name}
                            </Link>
                            <p className="mt-2 text-sm text-slate-300">Private PDF tools that run in your browser.</p>
                        </div>
                        <a href="https://www.linkedin.com/in/nijamhami/" target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white transition-colors hover:border-rose-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-300">
                            <CodeXml size={18} className="shrink-0 text-rose-300" aria-hidden="true" />
                            <span><span className="block font-semibold">Mohammathu Nijam</span><span className="block text-xs text-slate-300">Developer · LinkedIn</span></span>
                        </a>
                    </div>
                    <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3">
                        {groups.map(({ title, links }) => (
                            <nav key={title} aria-label={`Footer ${title.toLowerCase()}`}>
                                <p className="mb-1 text-sm font-bold text-white">{title}</p>
                                <ul className="flex flex-wrap gap-x-3 text-sm">
                                    {links.map(([href, label]) => <li key={href}><Link href={href} className={linkClass}>{label}</Link></li>)}
                                </ul>
                            </nav>
                        ))}
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/10 py-3 text-sm">
                    <p className="text-slate-300">&copy; {new Date().getFullYear()} {SITE.name}</p>
                    <nav aria-label="Legal">
                        <ul className="flex flex-wrap gap-x-4 gap-y-0.5">
                            {legalLinks.map(([href, label]) => <li key={href}><Link href={href} className={linkClass}>{label}</Link></li>)}
                        </ul>
                    </nav>
                </div>
            </div>
        </footer>
    );
}
