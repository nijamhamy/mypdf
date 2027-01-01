import {
  Files,
  Scissors,
  RotateCw,
  Stamp,
  Hash,
  Image as ImageIcon,
  FileText,
  Minimize2,
  FileOutput,
  Type,
  LayoutGrid,
  ScanLine,
  Award,
  QrCode,
  Receipt,
  Layers3,
  ScanText,
  PenLine,
  Contrast,
  Braces,
  Moon,
  ShieldAlert,
  FileDiff,
  Crop,
  BookOpen,
  FileCode2,
  Music,
  Sparkles,
  FileSpreadsheet,
  ShieldCheck,
  BookMarked,
  GraduationCap,
  Compass,
  type LucideIcon,
} from "lucide-react";

export type ToolCategory = "convert" | "organize" | "edit" | "optimize";

export interface ToolFaq {
  q: string;
  a: string;
}

export interface ToolInfo {
  id: string;
  title: string;
  href: string;
  category: ToolCategory;
  short: string;
  points: string[];
  keywords: string[];
  icon: LucideIcon;
  iconColor: string;
  cardBg: string;
  badge?: string;
  seoTitle: string;
  seoDescription: string;
  faqs: ToolFaq[];
  /** Unique introduction shown in the guide section. */
  intro?: string;
  /** Real situations where the tool helps. */
  useCases?: string[];
  /** Practical tips based on how the tool behaves. */
  tips?: string[];
  /** Honest limits of the tool. */
  limitations?: string[];
}

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  convert: "Convert",
  organize: "Organize",
  edit: "Edit",
  optimize: "Optimize",
};

export const TOOLS: ToolInfo[] = [
  {
    id: "deskew-pdf",
    title: "Auto-Deskew & Straighten PDF",
    href: "/deskew-pdf",
    category: "optimize",
    short: "Automatically detect tilt (-12° to +12°) and straighten crooked scanned PDF pages to 0.0°, clean dark scanner edges, and boost readability — 100% locally in your browser.",
    points: [
      "Automatic per-page skew angle detection (-12° to +12°) plus 0.1° manual fine-tune slider and instant Before/After preview",
      "Optional scan crispness contrast boost and clean dark scanner border removal",
      "100% browser-only privacy—ideal for crooked contracts, receipts, and exam scans",
    ],
    keywords: [
      "deskew pdf online free",
      "straighten crooked pdf scan",
      "fix tilted pdf pages",
      "auto straighten scanned pdf",
      "align crooked pdf free",
      "clean scanned pdf borders",
    ],
    icon: Compass,
    iconColor: "text-red-700",
    cardBg: "bg-red-50",
    badge: "Auto-Fix",
    seoTitle: "Auto-Deskew & Straighten Crooked PDF Scans Online Free – Browser-Only",
    seoDescription:
      "Automatically detect tilt angles and straighten crooked scanned PDF pages to 0.0°, remove dark scanner borders, and boost scan clarity 100% locally in your browser.",
    intro:
      "Fix tilted, crooked, or sideways-fed office and phone scans automatically without uploading sensitive documents. Our local projection-profile skew detector calculates the exact angle of each page and straightens it cleanly.",
    useCases: [
      "Straighten crooked multi-page contracts, legal exhibits, and tax receipts fed through an office ADF scanner",
      "Clean up dark scanner borders and boost text contrast before running OCR or printing",
    ],
    tips: [
      "Auto-Detect Per Page works best on text-heavy scans; for pages with mostly photos or diagrams, switch to Manual Angle for 0.1° control.",
    ],
    limitations: [
      "Straightening renders each page to an aligned high-DPI image inside the output PDF—run OCR afterwards if you also want selectable text.",
    ],
    faqs: [
      {
        q: "How does Auto-Deskew detect the crooked angle of each PDF page?",
        a: "It analyzes horizontal text-line projection variance across -12° to +12° in 0.1° steps directly inside your browser to find the exact angle where text lines sit perfectly level.",
      },
      {
        q: "Are my scanned PDFs uploaded to a server?",
        a: "Never. Rendering, angle detection, rotation, border cleanup, and PDF assembly all run locally in your browser.",
      },
    ],
  },
  {
    id: "pdf-study-cards",
    title: "PDF to Study Flashcards & Anki",
    href: "/pdf-study-cards",
    category: "convert",
    short: "Turn lecture PDFs & textbooks into interactive flip flashcards, Anki (.txt/.tsv) & Quizlet decks, and printable 8-per-page Cut-Out A4 Study Cards PDF — 100% free & browser-only.",
    points: [
      "Smart local extractor detects Definitions, Heading Concepts, Q&A Pairs & Cloze Fill-in-the-Blank cards with zero AI paywalls or uploads",
      "Interactive Flip-Card Study Mode with Mastery progress bar, Shuffle, Review Again / Got It & full Deck Editor",
      "Export Anki-ready .txt decks (with tags), 1-click Quizlet copy, JSON, or printable cut-out A4 Flashcards PDF",
    ],
    keywords: [
      "pdf to flashcards free",
      "pdf to anki deck generator",
      "convert pdf to quizlet",
      "study cards from pdf",
      "printable flashcards from pdf",
      "lecture notes to flashcards",
      "free exam flashcard maker",
    ],
    icon: GraduationCap,
    iconColor: "text-purple-700",
    cardBg: "bg-purple-50",
    badge: "Student Pro",
    seoTitle: "PDF to Study Flashcards, Anki & Quizlet Deck Generator – Free Offline Tool",
    seoDescription:
      "Convert textbooks, lecture slides, and exam PDFs into interactive flip flashcards, Anki (.txt) & Quizlet decks, and printable cut-out A4 flashcards PDF 100% locally in your browser.",
    intro:
      "Turn dense university lecture slides, medical/law notes, and textbook chapters into active-recall flashcards in seconds—no monthly AI subscription, no signup, and no file uploads.",
    useCases: [
      "Generate Anki and Quizlet study decks directly from university lecture PDFs and exam prep guides",
      "Practice active recall right in your browser using Flip Study Mode with live Mastery tracking",
      "Print neat 8-per-page A4 cut-out paper flashcards with dashed cut lines for offline exam revision",
    ],
    tips: [
      "In Anki Desktop, click File → Import, choose the downloaded -anki-deck.txt file, and keep Tab separator enabled—tags and page numbers import automatically.",
      "Switch to Edit All Cards to trim, merge, or add your own custom exam questions before exporting to Anki or Printable PDF.",
    ],
    limitations: [
      "Works on digital PDFs with selectable text. For photographed handwritten notes or scanned textbooks, run our OCR PDF tool first.",
    ],
    faqs: [
      {
        q: "How do I import the generated deck into Anki?",
        a: "Click 'Export Anki Deck (.txt)', open Anki Desktop or AnkiDroid, choose Import, and select the file. It uses Anki's native #separator:tab header with automatic page and topic tags.",
      },
      {
        q: "Does this require an AI API key or paid account?",
        a: "No. Everything runs 100% locally in your browser using fast structural heading, definition, Q&A, and cloze extraction—completely free with unlimited PDFs.",
      },
    ],
  },
  {
    id: "pdf-bookmarks",
    title: "PDF Bookmark & TOC Editor",
    href: "/pdf-bookmarks",
    category: "organize",
    short: "Add, edit, nest, reorder, or auto-detect PDF chapter bookmarks and insert a clickable Table of Contents page at Page 1 — free Adobe Acrobat alternative running 100% locally.",
    points: [
      "Reads existing PDF /Outlines automatically + 1-click Auto-Detect Headings scanner for chapters & sub-sections",
      "3-level nested bookmark tree (H1 → H2 → H3), Bulk Paste outline import, and Page-Interval generator",
      "Optional clickable Table of Contents page inserted at Page 1 with dot leaders + standard sidebar bookmarks for Chrome, Acrobat, Preview & Kindle",
    ],
    keywords: [
      "add bookmarks to pdf free",
      "pdf bookmark editor online",
      "create table of contents in pdf",
      "clickable toc pdf generator",
      "pdf outline editor",
      "edit pdf chapters without acrobat",
      "ebook pdf bookmarks tool",
    ],
    icon: BookMarked,
    iconColor: "text-blue-700",
    cardBg: "bg-blue-50",
    badge: "Acrobat Pro Free",
    seoTitle: "PDF Bookmark & Clickable Table of Contents Editor – Free Online (No Acrobat)",
    seoDescription:
      "Add, edit, nest, or auto-detect PDF bookmarks and generate a clickable Table of Contents page 100% locally in your browser. Works in Chrome, Adobe Acrobat, Apple Preview, and Kindle.",
    intro:
      "Organize long eBooks, university theses, legal binders, and merged reports with clickable sidebar bookmarks and a formatted Table of Contents page—without paying for Adobe Acrobat Pro or uploading your document.",
    useCases: [
      "Add clickable chapter bookmarks and a Table of Contents page to a university thesis, dissertation, or study guide",
      "Auto-detect headings across a 100-page merged legal binder or corporate handbook in one click",
      "Fix broken or missing PDF outlines before reading on Kindle, iPad GoodNotes, Notability, or Apple Preview",
    ],
    tips: [
      "Use the Bulk Paste button to paste a full list of 'Chapter Title | Page' lines (indent with 2 spaces for sub-chapters).",
      "When 'Insert clickable Table of Contents page at Page 1' is checked, all bookmark page numbers are automatically shifted so every link lands on the exact right page.",
    ],
    limitations: [
      "Auto-Detect Headings works best on digital PDFs with embedded text and clear heading font sizes; for scanned books, you can add or bulk-paste bookmarks manually.",
    ],
    faqs: [
      {
        q: "Will these PDF bookmarks work in Adobe Acrobat, Chrome, Apple Preview, and GoodNotes?",
        a: "Yes. The tool writes a standard ISO PDF /Outlines tree and sets PageMode to UseOutlines so every major desktop, web, and tablet PDF reader shows your clickable bookmark sidebar.",
      },
      {
        q: "Can it automatically create a clickable Table of Contents page inside the PDF?",
        a: "Yes. Keep 'Insert a styled, clickable Table of Contents page at Page 1' checked, and it will generate a clean TOC page with clickable links and automatically adjust all destination page numbers.",
      },
    ],
  },
  {
    id: "sanitize-pdf",
    title: "PDF Privacy Scrubber & Audit",
    href: "/sanitize-pdf",
    category: "edit",
    short: "Run a 0–100 Forensic Privacy Risk Audit on any PDF and permanently strip hidden Author metadata, XMP streams, comments, embedded JavaScript, tracking links & attachments locally.",
    points: [
      "Instant 0–100 Forensic Privacy Risk Score revealing exposed Author, Creator App, Producer, XMP XML streams, review comments, external URLs & embedded scripts",
      "1-Click Presets (Maximum Stealth, Resume / HR Safe, Legal / Court Filing) plus granular toggles and optional clean Title/Author override",
      "Before vs After verification + downloadable TXT Privacy Audit Report — 100% zero-knowledge in-browser processing",
    ],
    keywords: [
      "remove pdf metadata online",
      "pdf privacy scrubber",
      "sanitize pdf free",
      "strip author from pdf",
      "remove javascript from pdf",
      "clean hidden pdf comments",
      "pdf forensic audit tool",
      "legal pdf metadata remover",
    ],
    icon: ShieldCheck,
    iconColor: "text-teal-700",
    cardBg: "bg-teal-50",
    badge: "Forensic Pro",
    seoTitle: "PDF Privacy Scrubber & Forensic Metadata Audit – Remove Hidden PDF Data Free",
    seoDescription:
      "Inspect and scrub hidden Author names, Creator software, XMP edit history, comments, embedded JavaScript, and attachments from PDFs 100% locally in your browser with a 0–100 Privacy Risk Audit.",
    intro:
      "Every exported PDF quietly carries hidden fingerprints—your computer username, Word/Acrobat version, edit timestamps, XMP XML history, review comments, and sometimes embedded JavaScript or attachments. Audit and scrub all hidden leaks privately in your browser before sharing legal, HR, academic, or financial documents.",
    useCases: [
      "Sanitize legal contracts, court filings, and M&A briefs so internal author names and review comments never leak",
      "Clean resumes, CVs, and freelance proposals before sending to recruiters or clients",
      "Strip embedded JavaScript, OpenAction triggers, and hidden attachments from untrusted PDFs",
    ],
    tips: [
      "Use 'Resume / HR Safe' to keep clickable portfolio and LinkedIn URLs while wiping hidden author metadata and comments.",
      "Need to permanently black out visible account numbers or SSNs on the page itself? Pair this tool with our Permanent Redact PDF tool.",
    ],
    limitations: [
      "Scrubbing removes hidden metadata, XMP streams, annotations, scripts, and attachments without altering visible text—to hide visible text on a page, use Redact PDF.",
    ],
    faqs: [
      {
        q: "Are my confidential legal or HR PDFs uploaded to a server?",
        a: "Never. Both the forensic privacy audit and the metadata/script scrubbing run 100% locally inside your browser tab.",
      },
      {
        q: "What hidden data does PDF Privacy Scrubber remove?",
        a: "It removes Info dictionary metadata (Title, Author, Subject, Keywords, Creator, Producer, Creation/Modification Dates), hidden XMP XML metadata streams, comments/sticky notes/highlights, embedded JavaScript & OpenAction triggers, hidden embedded file attachments, and optionally links and AcroForm fields.",
      },
    ],
  },
  {
    id: "pdf-to-excel",
    title: "PDF to Excel & Bank Statement",
    href: "/pdf-to-excel",
    category: "convert",
    short: "Convert PDF bank statements, invoices & tables into real Microsoft Excel (.xlsx), CSV, JSON, or Google Sheets 100% locally in your browser — zero server uploads.",
    points: [
      "Private Bank Statement Mode merges wrapped multi-line descriptions, strips repeated page headers, and converts currency values into real Excel numbers for SUM()",
      "Live interactive spreadsheet preview lets you edit cells, delete noise rows, filter transactions, and combine all pages or keep per-page sheets",
      "Export real styled .xlsx Excel workbooks, UTF-8 CSV, structured JSON, or 1-click Copy for Google Sheets with zero cloud uploads",
    ],
    keywords: [
      "pdf to excel",
      "bank statement pdf to excel",
      "convert pdf table to csv",
      "extract tables from pdf free",
      "private pdf to xlsx converter",
      "pdf to google sheets",
      "invoice pdf to excel online",
      "offline pdf to excel",
    ],
    icon: FileSpreadsheet,
    iconColor: "text-emerald-700",
    cardBg: "bg-emerald-50",
    badge: "Privacy Pro",
    seoTitle: "Private PDF to Excel & Bank Statement Converter (.XLSX / .CSV) – Zero Uploads",
    seoDescription:
      "Convert PDF bank statements, invoices, and tables to real Microsoft Excel (.xlsx), CSV, JSON, or Google Sheets 100% locally in your browser. Zero uploads, live cell editing, and real numeric cells.",
    intro:
      "Turn confidential PDF bank statements, credit card bills, invoices, and financial tables into clean Microsoft Excel (.xlsx) and CSV spreadsheets without ever uploading sensitive account numbers to a remote server.",
    useCases: [
      "Convert monthly bank statements into Excel (.xlsx) or CSV for budgeting, tax preparation, QuickBooks, or Xero accounting",
      "Extract product price lists, supplier invoices, and financial reports into Google Sheets with 1-click TSV copy",
      "Clean multi-page PDF statements by automatically stripping repeated page headers and merging wrapped transaction descriptions",
    ],
    tips: [
      "If columns merge together on a dense statement, switch Column Gap Sensitivity to 'Tight' and click Re-Parse PDF.",
      "Keep 'Convert currency to real Excel numbers' enabled so formulas like =SUM() work immediately when you open the .xlsx file in Excel.",
    ],
    limitations: [
      "Works directly on digital PDFs containing embedded text (such as bank downloads and exported invoices). For scanned paper statements, run our OCR PDF tool first to create a searchable PDF.",
    ],
    faqs: [
      {
        q: "Is it safe to convert my bank statement PDF to Excel here?",
        a: "Yes. Every step—PDF coordinate parsing, table alignment, cell editing, and .xlsx/.csv file generation—runs 100% inside your browser tab. Your bank statement is never uploaded to any server.",
      },
      {
        q: "Does it export a real Microsoft Excel .xlsx file or just CSV?",
        a: "Both! You can download a real multi-sheet or combined .xlsx Excel workbook (with styled headers, auto-sized columns, and real numeric cells for SUM formulas), as well as UTF-8 CSV, JSON, and 1-click Google Sheets copy.",
      },
      {
        q: "What if my PDF bank statement is a scanned photo?",
        a: "Scanned PDFs contain images instead of text coordinates. First run the file through our free browser-only OCR PDF & Image tool to add a text layer, then import it here.",
      },
    ],
  },
  {
    id: "ai-prompt-studio",
    title: "AI Prompt Studio & HD Photo Enhancer",
    href: "/ai-prompt-studio",
    category: "edit",
    short: "Enhance old or blurry photos to 2×–4× HD locally in your browser, plus build scored image & task prompts for Google Gemini, ChatGPT, Claude, and Midjourney.",
    points: [
      "Instant browser-side Old Photo → HD Enhancer with 2×–4× upscale, unsharp-mask clarity, de-yellowing, auto-levels, denoise & Before/After split slider",
      "AI Image Prompt Builder for 4K photo restoration, cinematic scenes, YouTube thumbnails & product shots with live Prompt Quality Score",
      "Global AI Helper Hub with customizable fill-in-the-blank templates and 1-click launch for Gemini, ChatGPT & Claude",
    ],
    keywords: [
      "ai prompt generator",
      "old photo to hd",
      "photo enhancer online free",
      "ai photo restoration prompt",
      "gemini prompt builder",
      "chatgpt prompt helper",
      "claude prompt templates",
      "upscale image to 4k hd",
      "midjourney prompt generator",
    ],
    icon: Sparkles,
    iconColor: "text-indigo-700",
    cardBg: "bg-indigo-50",
    badge: "AI + HD",
    seoTitle: "AI Prompt Studio & Old Photo to HD Enhancer – Gemini, ChatGPT & Claude Helper",
    seoDescription:
      "Restore old or blurry photos to crisp 2×–4× HD locally in your browser, and craft high-scoring image & writing prompts for Google Gemini, ChatGPT, Claude, and Midjourney.",
    intro:
      "Combine instant client-side HD photo restoration with a global AI Prompt Studio built for Google Gemini, ChatGPT, Claude, and Midjourney. Upscale and de-yellow old photos privately on your device, or generate structured, high-scoring prompts for 4K photo restoration, coding, SEO writing, resumes, and viral content.",
    useCases: [
      "Upscale faded, blurry, or yellowed family photos to 2×–4× HD with auto-levels and unsharp-mask clarity without uploading them",
      "Generate identity-preserving 4K restoration and B&W colorization prompts to use with Google Gemini or ChatGPT image uploads",
      "Build cinematic, product, or YouTube thumbnail prompts with exact lens, lighting, and negative-prompt controls",
      "Customize proven templates for SEO articles, viral Shorts scripts, senior code debugging, ATS resume bullets, and fast exam learning",
    ],
    tips: [
      "For old faded scans, try the 'Restore Old Faded Photo' preset first, then fine-tune Warmth / De-Yellow to remove amber aging tint.",
      "Always keep 'Lock Facial Identity (100%)' enabled when writing old-photo restoration prompts for Gemini or ChatGPT so the AI preserves the real face.",
    ],
    limitations: [
      "The built-in browser HD enhancer performs deterministic local upscaling, denoising, auto-levels, and edge sharpening—it does not invent missing facial features; pair it with the AI restoration prompt tab in Gemini or ChatGPT for generative reconstruction.",
    ],
    faqs: [
      {
        q: "Are my old photos uploaded to any server in the HD Photo Enhancer?",
        a: "No. All upscaling (2×–4×), auto-levels, de-yellowing, denoising, and unsharp-mask sharpening run 100% locally on an HTML5 Canvas inside your browser.",
      },
      {
        q: "Does this AI Prompt Studio work with Gemini, ChatGPT, Claude, and Midjourney?",
        a: "Yes. Every prompt is structured for universal compatibility across Google Gemini, OpenAI ChatGPT, Anthropic Claude, and Midjourney, with 1-click Copy and direct launch buttons.",
      },
      {
        q: "How do I turn a blurry old photo into 4K HD using both tabs?",
        a: "First, clean and upscale the photo locally in the Old Photo → HD Enhancer tab and download it. Next, copy the 'Restore Old / Blurry Photo to 4K HD' prompt from the AI Image Prompt Studio tab and upload your photo with that prompt in Gemini or ChatGPT.",
      },
    ],
  },
  {
    id: "audio-converter",
    title: "Audio Converter & Studio",
    href: "/audio-converter",
    category: "convert",
    short: "Convert MP3, WAV, M4A, OGG, FLAC, and video files to MP3 (up to 320 kbps), lossless WAV (16/24-bit), AIFF, or WebM Opus — with waveform trim, normalize, speed, fades, ID3 tags & batch ZIP.",
    points: [
      "Convert any browser-playable audio or video (MP4, WebM, MOV) into MP3, WAV (16/24-bit), AIFF, or WebM Opus",
      "Pro studio DSP: interactive waveform trim, Auto-Normalize (-1 dB), volume boost, fade in/out, playback speed, reverse & Mono/Stereo",
      "Batch convert multiple tracks at once with ID3v2 MP3 metadata editor and 1-click ZIP download — 100% local in your browser",
    ],
    keywords: [
      "audio converter",
      "mp3 converter",
      "wav to mp3",
      "mp4 to mp3",
      "video to mp3",
      "m4a to mp3",
      "ogg to mp3",
      "flac to mp3",
      "audio trimmer",
      "normalize audio online",
      "free browser audio converter",
    ],
    icon: Music,
    iconColor: "text-fuchsia-700",
    cardBg: "bg-fuchsia-50",
    badge: "Pro Studio",
    seoTitle: "Free Online Audio Converter – MP3, WAV, AIFF, WebM & Video to MP3",
    seoDescription:
      "Convert audio and video files to MP3 (64–320 kbps), lossless 16/24-bit WAV, AIFF, or WebM Opus directly in your browser. Includes waveform trimming, auto-normalize, fade in/out, speed control, ID3 tags, and batch ZIP export.",
    intro:
      "Convert music, voice notes, podcasts, and video soundtracks without uploading a single byte to a server. Decode MP3, WAV, M4A, AAC, OGG, FLAC, WebM, and MP4/MOV video tracks locally, polish them with studio DSP controls, and export crisp MP3, lossless WAV, AIFF, or WebM Opus files.",
    useCases: [
      "Extract MP3 audio from MP4, WebM, or MOV screen recordings and phone videos without installing software",
      "Convert large studio WAV or FLAC masters into lightweight 192–320 kbps MP3s with embedded Title/Artist ID3 tags",
      "Trim podcast intros/outros on a live waveform, auto-normalize quiet voice memos to -1 dB, and add smooth fade-in/fade-out",
      "Batch-convert an entire folder of audio clips into uniform Mono 16 kHz / 44.1 kHz tracks and download them as one ZIP",
    ],
    tips: [
      "Use 192 kbps or 320 kbps MP3 for music, and 96–128 kbps Mono MP3 for voice memos or podcasts to cut file size in half.",
      "Turn on Auto-Normalize (-1 dB) when converting quiet phone recordings so speech sounds clear without clipping.",
      "You can drop MP4 or WebM video files directly into the converter to extract only the audio track as MP3 or WAV.",
    ],
    limitations: [
      "Input formats depend on your browser's built-in media decoders (Chrome, Edge, Safari, and Firefox support MP3, WAV, M4A/AAC, OGG, FLAC, WebM, and MP4 audio).",
      "Very long multi-hour uncompressed audio files require more browser RAM during offline DSP rendering.",
    ],
    faqs: [
      {
        q: "Are my audio or video files uploaded to any server?",
        a: "No. Decoding, waveform rendering, DSP effects (trim, normalize, fade, speed), and MP3/WAV/AIFF/WebM encoding all run locally inside your browser tab.",
      },
      {
        q: "Can I extract MP3 audio from an MP4 video?",
        a: "Yes. Drop an MP4, WebM, or MOV video file into the Audio Converter, choose MP3 (64–320 kbps), and click Convert — only the audio track is extracted and encoded.",
      },
      {
        q: "What output formats and bitrates are supported?",
        a: "You can export MP3 (64, 96, 128, 192, 256, or 320 kbps with ID3v2 tags), lossless WAV (16-bit or 24-bit PCM), lossless AIFF (16-bit PCM), and WebM Opus.",
      },
      {
        q: "Can I convert multiple audio files at once?",
        a: "Yes. Drop multiple audio or video files into the queue, apply your chosen format and studio settings, and click Convert All to download every track individually or in a single ZIP archive.",
      },
    ],
  },
  {
    id: "dark-mode-pdf",
    title: "Dark Mode PDF Inverter",
    href: "/dark-mode-pdf",
    category: "convert",
    short: "Invert bright white PDFs into eye-friendly OLED Black, Charcoal, Midnight Blue, Amber Night, or Sepia PDFs for night reading.",
    points: [
      "5 night-reading themes: OLED Black, Soft Charcoal, Midnight Blue, Amber Night, and Warm Sepia",
      "Smart photo preservation keeps color charts and illustrations natural",
      "Live Before/After page preview, contrast boost, and 100% browser-side privacy",
    ],
    keywords: [
      "dark mode PDF",
      "invert PDF colors",
      "convert PDF to dark mode",
      "night reading PDF",
      "OLED black PDF",
      "sepia PDF converter",
    ],
    icon: Moon,
    iconColor: "text-slate-900",
    cardBg: "bg-slate-100 border-slate-300",
    badge: "New",
    seoTitle: "Dark Mode & Invert PDF Converter for Night Reading",
    seoDescription:
      "Convert white PDF textbooks and slides into eye-friendly Dark Mode (OLED Black, Charcoal, Midnight Blue, Amber, or Sepia) with smart photo preservation. 100% private in your browser.",
    faqs: [
      {
        q: "Will inverting a PDF ruin color photos and diagrams?",
        a: "No, when 'Smart-preserve color photos & diagrams' is enabled, saturated color graphics and photos stay natural while white paper and black text are converted to your chosen dark theme.",
      },
      {
        q: "Which theme is best for late-night studying on tablets?",
        a: "OLED Pure Black saves battery on AMOLED tablets and phones, while Soft Charcoal and Amber Night reduce glare and blue light for long reading sessions.",
      },
      {
        q: "Are my PDF textbooks uploaded to a server?",
        a: "No. Every page is rendered and converted locally in your browser memory.",
      },
    ],
  },
  {
    id: "redact-pdf",
    title: "Redact PDF (Permanent Blackout)",
    href: "/redact-pdf",
    category: "edit",
    short: "Permanently black out sensitive numbers, names, and clauses so hidden text can never be copied or recovered.",
    points: [
      "Click-and-drag blackout boxes with custom fill color and optional REDACTED label",
      "Permanently flattens redacted pages at 200 DPI to destroy underlying selectable text",
      "Runs 100% offline in your browser — ideal for bank statements, IDs, and legal contracts",
    ],
    keywords: [
      "redact PDF online free",
      "black out text in PDF permanently",
      "hide sensitive info in PDF",
      "offline PDF redaction",
      "censor PDF",
    ],
    icon: ShieldAlert,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    badge: "New",
    seoTitle: "Redact PDF Permanently — Black Out Sensitive Information",
    seoDescription:
      "Permanently black out sensitive text, account numbers, and signatures in PDFs. Redacted pages are burned into flat images so hidden data can never be copied. 100% browser-based.",
    faqs: [
      {
        q: "Can someone copy-paste the text hidden underneath a redaction box?",
        a: "No. Any page containing a redaction box is permanently rasterized with the blackout burned into the pixels, destroying the underlying PDF text layer.",
      },
      {
        q: "Are unredacted pages kept sharp and selectable?",
        a: "Yes. Pages without redactions are copied directly from your original PDF without rasterization.",
      },
      {
        q: "Is it safe to redact bank statements or ID documents here?",
        a: "Yes. Your PDF is processed strictly inside your browser and is never uploaded to any server.",
      },
    ],
  },
  {
    id: "compare-pdf",
    title: "Compare PDF (Visual & Text Diff)",
    href: "/compare-pdf",
    category: "edit",
    short: "Compare two PDF versions side-by-side with pixel difference highlights and added/removed text diff.",
    points: [
      "Visual Diff Overlay highlights every changed pixel in bright red with percentage changed",
      "Side-by-Side page viewer plus Text Diff showing added and removed words",
      "Download visual diff snapshots as PNG — 100% free and private in your browser",
    ],
    keywords: [
      "compare two PDF files",
      "PDF diff online free",
      "visual PDF comparison",
      "find differences between two PDFs",
      "contract PDF compare",
    ],
    icon: FileDiff,
    iconColor: "text-indigo-700",
    cardBg: "bg-indigo-50 border-indigo-200",
    badge: "New",
    seoTitle: "Compare Two PDF Files — Visual & Text Diff Online Free",
    seoDescription:
      "Compare two PDF documents side-by-side with pixel diff highlights and text comparison. Spot contract edits, number changes, and layout shifts locally in your browser.",
    faqs: [
      {
        q: "How does Visual Diff Overlay detect changes?",
        a: "It renders matching pages from both PDFs and compares pixels with an adjustable tolerance slider, highlighting differences in red so even tiny number or layout edits stand out.",
      },
      {
        q: "Can it compare scanned PDFs too?",
        a: "Yes. The Visual Diff Overlay and Side-by-Side modes work on both digital and scanned PDFs. Text Diff works on PDFs that contain selectable text.",
      },
      {
        q: "Are my confidential contracts uploaded?",
        a: "No. Both PDFs are parsed and compared entirely on your device.",
      },
    ],
  },
  {
    id: "crop-pdf",
    title: "Crop PDF Margins & Auto-Trim",
    href: "/crop-pdf",
    category: "organize",
    short: "Auto-trim white margins or crop PDF pages losslessly for Kindle, tablets, and clean printing.",
    points: [
      "1-click Auto-Trim Whitespace detects empty margins automatically",
      "Live red crop overlay with Top, Bottom, Left, Right sliders",
      "Apply to All, Current, Odd, or Even pages with lossless vector output",
    ],
    keywords: [
      "crop PDF margins",
      "trim PDF whitespace",
      "auto crop PDF for Kindle",
      "remove white borders from PDF",
      "crop PDF online free",
    ],
    icon: Crop,
    iconColor: "text-amber-700",
    cardBg: "bg-amber-50 border-amber-200",
    badge: "New",
    seoTitle: "Crop PDF Margins & Auto-Trim Whitespace Online Free",
    seoDescription:
      "Trim white margins from PDFs for Kindle, tablets, or printing. Auto-detect whitespace in one click or set custom Top, Bottom, Left, and Right margins with lossless vector output.",
    faqs: [
      {
        q: "Does cropping reduce PDF text sharpness?",
        a: "No. This tool updates each page's vector CropBox and MediaBox directly, keeping all fonts and graphics 100% sharp and selectable.",
      },
      {
        q: "Can I crop odd and even pages differently for scanned books?",
        a: "Yes. Choose Odd pages or Even pages in the 'Apply crop to' dropdown to trim asymmetric left/right book binding margins.",
      },
    ],
  },
  {
    id: "booklet-nup-pdf",
    title: "Booklet & N-Up PDF Printer",
    href: "/booklet-nup-pdf",
    category: "organize",
    short: "Create foldable saddle-stitch booklets or combine 2, 4, 6, or 9 PDF pages per A4/Letter sheet.",
    points: [
      "Automatic saddle-stitch booklet imposition for double-sided folding",
      "2-Up, 4-Up (2×2), 6-Up (3×2), and 9-Up (3×3) layouts on A4 or Letter",
      "Visual sheet order preview, custom margins, page borders, and lossless vector output",
    ],
    keywords: [
      "PDF booklet maker",
      "print 2 pages per sheet PDF",
      "4 up PDF printer",
      "N-up PDF online free",
      "saddle stitch booklet PDF",
    ],
    icon: BookOpen,
    iconColor: "text-blue-700",
    cardBg: "bg-blue-50 border-blue-200",
    badge: "New",
    seoTitle: "Booklet & N-Up PDF Printer (2-Up, 4-Up, 6-Up, 9-Up)",
    seoDescription:
      "Arrange PDF pages into a foldable saddle-stitch booklet or print 2, 4, 6, or 9 pages per A4/Letter sheet. Lossless vector layout with sheet preview in your browser.",
    faqs: [
      {
        q: "How do I print the generated Booklet PDF?",
        a: "Open the downloaded PDF, enable Double-Sided (Duplex) printing, choose 'Flip on short edge', print, and fold the stack in half.",
      },
      {
        q: "What if my PDF page count is not a multiple of 4?",
        a: "Booklet mode automatically pads the end with blank pages to the next multiple of 4 so every folded sheet aligns properly.",
      },
    ],
  },
  {
    id: "markdown-to-pdf",
    title: "Markdown to Styled PDF",
    href: "/markdown-to-pdf",
    category: "convert",
    short: "Convert Markdown (.md) notes, READMEs, and AI outputs into styled PDFs with 5 print themes and live preview.",
    points: [
      "Supports GFM tables, fenced code blocks, task checklists, and blockquotes",
      "5 print-ready themes: Clean Modern, Academic Serif, Developer Tech, Executive, Minimal",
      "Export crisp vector PDF, standalone HTML, or Markdown locally in your browser",
    ],
    keywords: [
      "markdown to PDF online free",
      "convert md to PDF",
      "README to PDF",
      "ChatGPT markdown to PDF",
      "styled markdown PDF",
    ],
    icon: FileCode2,
    iconColor: "text-emerald-700",
    cardBg: "bg-emerald-50 border-emerald-200",
    badge: "New",
    seoTitle: "Markdown to Styled PDF Converter Online Free",
    seoDescription:
      "Convert Markdown (.md) files, READMEs, and study notes into clean, styled PDFs with tables, code blocks, checklists, and 5 print themes — 100% locally in your browser.",
    faqs: [
      {
        q: "Does it support GitHub-flavored Markdown tables and checklists?",
        a: "Yes. Pipe tables, fenced code blocks, task checklists (- [x]), blockquotes, headings, and inline formatting render cleanly.",
      },
      {
        q: "Is the exported PDF selectable vector text?",
        a: "Yes. Using Save as PDF preserves selectable text, crisp vector fonts, and clickable links.",
      },
    ],
  },
  {
    id: "json-formatter",
    title: "JSON Formatter & Dev Workbench",
    href: "/json-formatter",
    category: "edit",
    short: "Format, validate, auto-repair, diff, query with JSONPath, explore in a tree, and convert JSON to TypeScript, YAML, CSV, XML or JSON Schema.",
    points: [
      "Strict validator with exact line & column error pointer plus 1-click Smart Auto-Fix",
      "Interactive Tree Explorer, JSONPath query filter, structural Diff, key sorting & escape/unescape",
      "Instant conversion to TypeScript interfaces, YAML, CSV, XML, and JSON Schema locally in your browser",
    ],
    keywords: [
      "JSON formatter",
      "JSON validator",
      "JSON beautifier",
      "JSON minifier",
      "JSON to TypeScript",
      "JSON to YAML",
      "JSON to CSV",
      "JSON diff compare",
      "JSONPath query",
      "fix broken JSON",
    ],
    icon: Braces,
    iconColor: "text-emerald-700",
    cardBg: "bg-emerald-50 border-emerald-200",
    badge: "New",
    seoTitle: "JSON Formatter, Validator & Dev Workbench (TS, YAML, Diff)",
    seoDescription:
      "Free browser-based JSON formatter and developer workbench. Validate, beautify, minify, auto-fix broken JSON, explore trees, compare diffs, query with JSONPath, and convert to TypeScript, YAML, CSV, XML, or JSON Schema.",
    faqs: [
      {
        q: "Is my JSON data uploaded to a server?",
        a: "No. All formatting, validation, auto-repair, diff comparison, and conversions run locally inside your browser. Sensitive API payloads, tokens, and internal configs never leave your device.",
      },
      {
        q: "What broken JSON issues can Smart Auto-Fix repair?",
        a: "Auto-Fix strips // and /* */ comments, removes trailing commas, converts single-quoted strings to double quotes, quotes unquoted object keys, and converts Python/JavaScript literals like True, False, None, and undefined into valid JSON.",
      },
      {
        q: "How do I convert JSON to TypeScript interfaces, YAML, or CSV?",
        a: "Paste or upload valid JSON, switch to the Convert tab, and pick TypeScript, YAML, CSV, XML, or JSON Schema. You can copy the output or download it with the proper file extension.",
      },
      {
        q: "How does the JSONPath query bar work?",
        a: "Type expressions such as $.users[0].name or $.users[*].email in the JSONPath Query bar on the Format tab to extract matching values in real time without modifying your original input.",
      },
      {
        q: "Can I compare two JSON API responses?",
        a: "Yes. Open the JSON Diff tab and paste the original JSON on the left and the modified JSON on the right. The tool recursively lists every added, removed, and changed path with before and after values.",
      },
      {
        q: "What file size can the JSON formatter handle?",
        a: "Files up to 15 MB can be uploaded directly via drag-and-drop or the Upload button. Very large multi-megabyte files format fastest in the Format tab with line wrapping turned off.",
      },
    ],
  },
  {
    id: "black-white-pdf",
    title: "Black & White PDF & Image Converter",
    href: "/black-white-pdf",
    category: "convert",
    short: "Convert color PDF books (150+ pages) and images into crisp, print-ready black & white or grayscale.",
    points: [
      "Clean 1-bit B&W with adaptive text sharpening and colored background removal",
      "Handles large 100–150+ page PDF books and batch images privately in your browser",
      "Live Before/After split preview, photo halftone, Enhanced Grayscale & Vector Grayscale",
    ],
    keywords: [
      "convert color PDF to black and white",
      "PDF to black and white",
      "grayscale PDF converter",
      "color book PDF to black and white",
      "image to black and white",
      "print ready B&W PDF",
    ],
    icon: Contrast,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    badge: "New",
    seoTitle: "Black & White PDF & Image Converter – Clean Print-Ready B&W",
    seoDescription:
      "Convert color PDF books (100–150+ pages) and images to crisp black and white or enhanced grayscale. Remove tinted backgrounds, keep text razor-sharp, and preview live in your browser.",
    faqs: [
      {
        q: "Can it handle a large 100 to 150 page color PDF book?",
        a: "Yes. Pages are processed one at a time to keep browser memory low, with a live progress bar and cancel support. For 150+ page books, Clean Black & White at 200–300 DPI or Fast Vector Grayscale gives the best speed and file size.",
      },
      {
        q: "Which mode gives the cleanest text for printing?",
        a: "Choose Clean Black & White (1-bit) with 300 DPI or 400 DPI. It uses adaptive local thresholding to make colored text solid black, turns tinted backgrounds and shadows pure white, and automatically halftones photos so they stay clear.",
      },
      {
        q: "Can I keep text selectable in the black & white PDF?",
        a: "Yes. Choose Vector Grayscale (Instant) for digital PDFs. It converts colors to grayscale without rasterizing pages, keeping all fonts selectable and razor-sharp at any zoom.",
      },
      {
        q: "Can I convert multiple color images to black & white or combine them into a PDF?",
        a: "Yes. Upload JPG, PNG, WebP, BMP, or AVIF images and choose either separate black & white images (with ZIP download) or combine all converted images into a single black & white PDF.",
      },
      {
        q: "Are my PDF books or images uploaded to a server?",
        a: "No. All processing happens locally inside your browser on your own device.",
      },
    ],
  },
  {
    id: "sign-pdf",
    title: "PDF Signer & E-Signature Maker",
    href: "/sign-pdf",
    category: "edit",
    short: "Draw, type or upload a signature and place it on a PDF page in your browser.",
    points: ["Create a signature with a mouse, finger, keyboard or photo", "Remove a light paper background and export transparent PNG", "Preview, resize and copy signatures to multiple PDF pages"],
    keywords: ["sign PDF online", "PDF signer", "e-signature maker", "transparent signature PNG", "draw signature online"],
    icon: PenLine,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    seoTitle: "Free PDF Signer & E-Signature Maker",
    seoDescription: "Draw, type or upload a signature. Remove a light photo background, download transparent PNG, or place the signature on a PDF privately in your browser.",
    faqs: [
      { q: "Can I make a signature without uploading a PDF?", a: "Yes. Draw, type or upload a signature, then download its transparent PNG or an A4 PDF with the signature centered on the page." },
      { q: "How do I make a handwritten signature photo transparent?", a: "Use Upload photo, enable Remove light background, and adjust the threshold to retain the ink. A tightly cropped photo of dark ink on white paper works best." },
      { q: "Is this a cryptographic digital signature?", a: "The tool adds a visible signature mark to the page. It does not apply a digital certificate or record a verification trail. Keep digitally signed originals because edits can affect existing signature validation." },
      { q: "Can I sign more than one page?", a: "Yes. Place a signature on a page, select it and copy it to a page range. You can also place and adjust different signatures individually." },
    ],
  },
  {
    id: "ocr-pdf-image",
    title: "PDF & Image OCR",
    href: "/ocr-pdf-image",
    category: "convert",
    short: "Extract editable text from scans or photos and create a searchable PDF.",
    points: ["OCR for scanned PDFs, JPG, PNG, WebP and AVIF", "40 languages, optional English and page layout controls", "Review, copy or download text and export a searchable PDF"],
    keywords: ["PDF OCR", "image to text", "image to searchable text", "searchable PDF", "Tamil OCR", "Arabic OCR"],
    icon: ScanText,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    seoTitle: "Free PDF OCR & Image to Text Converter",
    seoDescription: "Extract text from scanned PDFs and photos with browser OCR. Choose from 40 languages, edit the text, and download TXT or a searchable PDF.",
    faqs: [
      { q: "What is a searchable PDF?", a: "It retains the visible page and adds an invisible OCR text layer. You can search or select words that OCR recognized." },
      { q: "Can I recognize Tamil, Arabic or Hindi text?", a: "Yes. Choose the main document language, then enable English as well for bilingual pages. Clear printed text usually gives better results than handwriting or blurry scans." },
      { q: "Do my text corrections change the PDF?", a: "Corrections are included in copied text and TXT downloads. The PDF text layer uses the original OCR result and its positions on the page." },
      { q: "Where are my documents processed?", a: "OCR runs in your browser. The first time you use a language, the browser may download OCR files. Your documents are processed on your device." },
    ],
  },
  {
    id: "flatten-pdf",
    title: "Flatten PDF",
    href: "/flatten-pdf",
    category: "edit",
    short: "Turn filled PDF forms into fixed page content or flatten visible pages as images.",
    points: ["Flatten form fields while retaining page text", "Render visible annotations in an image-only copy", "Preview and download up to 20 PDFs or one ZIP"],
    keywords: ["flatten PDF", "flatten fillable PDF form", "flatten PDF annotations", "flatten a filled PDF"],
    icon: Layers3,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    seoTitle: "Flatten PDF Online: Fix Filled Form Fields and Annotations",
    seoDescription: "Flatten filled PDF form fields or create image-only copies of visible pages and annotations. Process up to 20 PDFs in your browser.",
    faqs: [
      { q: "Which mode should I use for a filled form?", a: "Choose Form fields only to make interactive form fields part of the page while retaining existing searchable text. Choose Full-page flattening for an image-only copy of the visible page and annotation appearances." },
      { q: "Does flattening prevent all later edits?", a: "Flattening removes the original editable fields or layers in the chosen mode. A PDF editor can still replace or alter page content. Flattening does not provide tamper protection." },
      { q: "Can I flatten an already signed PDF?", a: "Keep the signed original. Full-page flattening can produce a visual copy, but the new file does not retain the digital signature or its validation." },
      { q: "Are my documents uploaded?", a: "The files and any entered PDF password are processed in your browser. PDFs are saved back to your device." },
    ],
  },
  {
    id: "resume-cv-builder",
    title: "ATS-Friendly Resume & CV Builder",
    href: "/resume-cv-builder",
    category: "edit",
    short: "Build a single-column resume or CV with selectable PDF text, a live preview and editable projects.",
    points: ["50 templates with standard resume sections", "Work experience, education, skills, projects and certifications", "Selectable-text PDF and plain text downloads"],
    keywords: ["ATS friendly resume builder", "CV maker PDF", "single-column resume templates", "selectable text resume"],
    icon: FileText,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    seoTitle: "Free ATS-Friendly Resume & CV Builder with PDF Download",
    seoDescription: "Build a single-column resume with 50 templates and a live preview. Edit your work history, skills and education, then export selectable PDF text.",
    faqs: [
      { q: "What makes these resume templates suitable for ATS parsing?", a: "The templates keep content in one column with standard headings and contact details in the main document. PDF exports use selectable text. Each recruiting system interprets documents differently." },
      { q: "Can I add a photo to my CV?", a: "Yes. Upload a PNG, JPG or WebP photo and turn on Include photo in exports when you need it. The option starts off for a plain ATS submission." },
      { q: "How do I save my resume in a non-Latin script?", a: "The editor provides Save as PDF through the browser print dialog for text outside the direct export fonts. Make sure the preview shows your characters before exporting." },
      { q: "Can I resume editing later?", a: "Save an editable resume project and import it later. The editor also keeps a local browser draft when device storage is available." },
    ],
  },
  {
    id: "invoice-maker",
    title: "Invoice Maker",
    href: "/invoice-maker",
    category: "edit",
    short: "Create a business invoice with line items, tax, discounts and payment balances. Export PDF or PNG.",
    points: ["Worldwide currency codes and locale formatting", "Tax-inclusive and tax-exclusive prices with item and invoice discounts", "Branded PDF, PNG and editable project downloads"],
    keywords: ["invoice maker", "invoice generator", "invoice with tax", "download invoice PDF", "invoice with discount"],
    icon: Receipt,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    seoTitle: "Free Invoice Maker with Tax, Discounts and PDF Download",
    seoDescription: "Make a business invoice with your currency, logo, tax and discounts. Calculate the balance due, save an editable draft and download PDF or PNG.",
    faqs: [
      { q: "Can I use a currency other than USD?", a: "Yes. Choose a currency code and number and date format. The tool uses the currency’s decimal precision. Changing currencies keeps the numbers you entered without converting their value." },
      { q: "How are discounts and tax calculated?", a: "Item discounts are applied first. An invoice discount is allocated across items based on their discounted values. Tax is then added to tax-exclusive amounts or extracted from tax-inclusive amounts. Shipping can have its own tax rate." },
      { q: "Can I reopen an invoice to edit it later?", a: "The editor keeps a local draft on this device when storage is available. Use Save project to download an editable file, then Import project to reopen it." },
      { q: "Can I download a multi-page invoice?", a: "PDF contains all pages in one file. For images, a single-page invoice downloads as a PNG, and multi-page invoices download as a ZIP with one PNG per page." },
    ],
  },
  {
    id: "qr-code-generator",
    title: "QR Code Generator",
    href: "/qr-code-generator",
    category: "edit",
    short: "Create custom QR codes for links, social profiles, contacts, locations and Wi-Fi.",
    points: ["11 content types, including WhatsApp, vCard and calendar events", "Logo upload, social icons, colors and module shapes", "Scan-check your design and export PNG or vector SVG"],
    keywords: ["QR code generator", "QR code with logo", "WhatsApp QR", "Wi-Fi QR code", "vCard QR code", "SVG QR code"],
    icon: QrCode,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    seoTitle: "Free QR Code Generator with Logo, PNG and SVG",
    seoDescription: "Generate and scan-check QR codes for links, WhatsApp, social profiles, contacts, Wi-Fi and locations. Add a logo and download PNG or vector SVG.",
    faqs: [
      { q: "Can I put a logo or social icon in my QR code?", a: "Yes. Choose a built-in icon or upload a PNG, JPG or WebP logo. The tool uses high error correction with center icons and checks that it can decode the complete design before exporting." },
      { q: "Can I change the destination after downloading a QR code?", a: "The code stores the destination you enter. Generate a new code to change that address, or keep the same URL and update the page it points to." },
      { q: "What is the best format for printing a QR code?", a: "SVG keeps the QR modules as vectors when resized. Leave the light margin around all four sides and test a printed sample at the intended size." },
      { q: "Are my QR contents uploaded?", a: "The generator encodes and checks the QR code in your browser. Anyone who scans or decodes the resulting image can read its embedded content, including a Wi-Fi password." },
    ],
  },
  {
    id: "certificate-maker",
    title: "Certificate Maker",
    href: "/certificate-maker",
    category: "edit",
    short: "Design a certificate from 50 portrait and landscape templates with multilingual text and editable layers.",
    points: ["Customize text, colors, shapes and images", "Save editable projects and reopen them later", "Export as SVG, PNG or PDF through the print dialog"],
    keywords: ["certificate maker", "certificate templates", "Tamil certificate maker", "Arabic certificate design", "certificate of achievement"],
    icon: Award,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    seoTitle: "Free Certificate Maker with 50 Editable Templates",
    seoDescription: "Create custom certificates in English, Tamil, Arabic, Hindi and more. Edit 50 landscape and portrait templates, save your project and export PDF, SVG or PNG.",
    faqs: [
      { q: "Can I create a certificate in Tamil, Arabic or Hindi?", a: "Yes. Choose a font for your script and enter Unicode text. Arabic and other right-to-left scripts can use automatic or explicit right-to-left direction. Other scripts can use the fonts available on your device." },
      { q: "Can I resume editing a certificate later?", a: "Save an editable project file and use Import project to reopen it. The editor also keeps a local draft in this browser when storage is available." },
      { q: "Which certificate exports are vector?", a: "SVG keeps text, shapes and frames as vectors. Save as PDF opens your browser’s print dialog. PNG is a raster image. Added photos and logos in raster formats remain raster images." },
      { q: "Are there portrait and landscape certificates?", a: "Yes. The gallery has 25 portrait and 25 landscape templates. The editor supports A4 and US Letter." },
    ],
  },
  {
    id: "paperluma-scan",
    title: "PaperLuma Scan",
    href: "/paperluma-scan",
    category: "convert",
    short: "Scan document photos to one PDF with automatic paper cropping, batch filters and a drawn signature.",
    points: [
      "Choose up to 250 JPG, PNG, WebP or AVIF photos",
      "Detect paper edges and straighten the perspective with four movable corners",
      "Apply one filter to the batch, add a signature and export to A4",
    ],
    keywords: ["document scanner", "scan photos to PDF", "batch photo scanner", "auto crop paper", "A4 scan", "shadow removal"],
    icon: ScanLine,
    iconColor: "text-red-700",
    cardBg: "bg-red-50 border-red-200",
    seoTitle: "Scan Document Photos to PDF with PaperLuma",
    seoDescription: "Turn up to 250 document photos into a PDF. Detect and crop paper edges, remove shadows, apply filters in bulk, sign pages and fit them to A4 in your browser.",
    faqs: [
      { q: "How many document photos can I scan at once?", a: "A batch accepts up to 250 photos. Large exports depend on your device’s available memory. If a phone struggles, try Smaller file or export fewer photos at a time." },
      { q: "What if automatic paper detection misses an edge?", a: "Open Edit crop and drag the four corners onto the paper. Focus a corner and use the arrow keys to move it with a keyboard. Reset crop restores the full photo." },
      { q: "Does PaperLuma upload my scans or signature?", a: "The photos and the strokes you draw are processed in your browser. The PDF is downloaded to your device." },
      { q: "Can I search or edit the text in the scan?", a: "PaperLuma produces an image-based PDF. For editable text, open the PDF in MyPDF’s PDF to Word tool and choose Scanned PDF (OCR)." },
      { q: "What kind of signature does the tool add?", a: "The tool adds a visible handwritten mark to selected pages. It is a graphic and carries no certificate-based verification." },
    ],
  },
  {
    id: "pdf-to-jpg",
    title: "PDF to JPG",
    href: "/pdf-to-jpg",
    category: "convert",
    short: "Save PDF pages as JPG, PNG or WebP images at the resolution you choose.",
    points: [
      "72–300 DPI with pixel size preview",
      "Pick pages from thumbnails",
      "Several pages download as a ZIP",
    ],
    keywords: [
      "pdf to jpg converter",
      "pdf to jpg online free",
      "convert pdf to jpg",
      "pdf to image converter",
      "pdf to png converter",
      "pdf to webp converter",
      "pdf page to jpg",
      "save pdf as jpg",
    ],
    icon: ImageIcon,
    iconColor: "text-amber-500",
    cardBg: "bg-amber-50 hover:bg-amber-100 border-amber-200",
    badge: "Advanced",
    seoTitle: "PDF to JPG Converter Online – Save PDF Pages as Images",
    seoDescription:
      "Convert selected PDF pages to JPG, PNG or WebP images in your browser. Choose the resolution and pages; the file is not uploaded to our server.",
    intro:
      "This tool draws each page you select as a picture at the resolution you choose and saves it as JPG, PNG or WebP. It creates an image of the whole page; it does not pull out the separate photos stored inside the PDF.",
    useCases: [
      "Share one page of a document as a picture in a chat or email.",
      "Place a page in a slide deck or another document that accepts images.",
      "Create a preview image of the first page of a report.",
    ],
    tips: [
      "Use 150 DPI for screen use and 300 DPI when you plan to print.",
      "Choose PNG for sharp text and diagrams, and JPG or WebP for smaller files.",
      "Select only the pages you need; several pages are delivered together as a ZIP.",
    ],
    limitations: [
      "Very large pages or high DPI settings are reduced automatically to stay near 25 megapixels per page.",
      "Password-protected PDFs cannot be opened by this tool.",
      "WebP output depends on your browser; choose JPG or PNG if it is not available.",
    ],
    faqs: [
      {
        q: "How do I convert a PDF to JPG?",
        a: "Choose a PDF, select the pages you want, pick JPG, PNG or WebP and a resolution, then convert and download the images.",
      },
      {
        q: "Does this extract the photos inside my PDF?",
        a: "No. It saves each selected page as an image, including its text and graphics. It does not extract embedded pictures separately.",
      },
      {
        q: "Which DPI should I choose?",
        a: "72 to 150 DPI is usually enough for screens. Use 200 to 300 DPI for printing, remembering that higher values create larger files.",
      },
      {
        q: "What happens if I convert more than one page?",
        a: "The images are packaged together in one ZIP file, with the page number in each file name.",
      },
      {
        q: "Why was my image smaller than I expected?",
        a: "Pages that would exceed about 25 megapixels at the chosen DPI are scaled down to avoid running out of browser memory. The estimated size is shown before you convert.",
      },
      {
        q: "Is my PDF uploaded?",
        a: "No. The pages are drawn in your browser on your own device, and the file is not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "jpg-to-pdf",
    title: "JPG to PDF",
    href: "/jpg-to-pdf",
    category: "convert",
    short: "Turn JPG, PNG, WebP and other images into one PDF with page size and quality options.",
    points: [
      "Reorder and rotate images",
      "A4, Letter, Legal or fit to image",
      "Quality presets to shrink the file",
    ],
    keywords: [
      "jpg to pdf converter",
      "jpg to pdf online free",
      "convert jpg to pdf",
      "png to pdf converter",
      "image to pdf converter",
      "combine images into pdf",
      "multiple images to pdf",
      "photo to pdf converter",
    ],
    icon: FileText,
    iconColor: "text-purple-500",
    cardBg: "bg-purple-50 hover:bg-purple-100 border-purple-200",
    badge: "Advanced",
    seoTitle: "JPG to PDF Converter Online – Combine Images into One PDF",
    seoDescription:
      "Combine JPG, PNG, WebP and other images into one PDF in your browser. Reorder, rotate and choose the page size; images are not uploaded to our server.",
    intro:
      "This tool places each image on its own page of a single PDF, in the order you set. You choose the page size and a quality preset that trades file size against sharpness.",
    useCases: [
      "Combine photographed pages of a document into one PDF.",
      "Send several photos or receipts as a single attachment.",
      "Prepare scanned images for a form that accepts only PDF files.",
    ],
    tips: [
      "Arrange the images in the right order before creating the PDF.",
      "Use Fit to image to avoid white borders, or A4 or Letter if the PDF will be printed.",
      "Choose a smaller quality preset when the PDF has to stay under an upload limit.",
    ],
    limitations: [
      "Many large photos can use a lot of browser memory; try fewer images at a time if the page slows down.",
      "The result is made of pictures, so the PDF has no selectable text unless the source images were already processed with OCR.",
    ],
    faqs: [
      {
        q: "How do I convert JPG to PDF?",
        a: "Add one or more images, arrange them in order, choose the page size and quality, then create and download the PDF.",
      },
      {
        q: "Can I put several images into one PDF?",
        a: "Yes. Each image becomes one page, in the order shown in the list.",
      },
      {
        q: "Which image formats can I use?",
        a: "JPG, JPEG, PNG, WebP, GIF, BMP and AVIF images can be added, depending on what your browser can open.",
      },
      {
        q: "Can I change the order or rotate an image?",
        a: "Yes. Drag images into a new order or use the move buttons, and rotate any image before creating the PDF.",
      },
      {
        q: "Will the PDF contain searchable text?",
        a: "No. The pages are images. Use an OCR tool if you need to search or copy the text.",
      },
      {
        q: "Are my images uploaded?",
        a: "No. The PDF is created in your browser on your device, and the images are not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "pdf-to-word",
    title: "PDF to Word",
    href: "/pdf-to-word",
    category: "convert",
    short: "Convert a PDF to an editable Word document, with OCR for scanned files.",
    points: [
      "Editable text with headings and bullets",
      "OCR for scanned PDFs",
      "Pick pages and keep page breaks",
    ],
    keywords: [
      "pdf to word converter",
      "pdf to word online free",
      "convert pdf to word",
      "pdf to docx converter",
      "pdf to editable word",
      "extract text from pdf",
      "scanned pdf to word ocr",
      "tamil pdf to word",
      "arabic pdf to word",
      "pdf to word without upload",
    ],
    icon: FileOutput,
    iconColor: "text-sky-500",
    cardBg: "bg-sky-50 hover:bg-sky-100 border-sky-200",
    badge: "Advanced",
    seoTitle: "PDF to Word Converter Online – Editable DOCX with OCR",
    seoDescription:
      "Convert PDF pages to a Word DOCX in your browser, with OCR for scans in many languages including Tamil and Arabic. Layout may differ from the original.",
    intro:
      "This tool rebuilds a PDF as a Word document in your browser. It has three methods: editable text for PDFs that already contain selectable text, OCR for scanned pages, and page images when keeping the appearance matters more than editing.",
    useCases: [
      "Edit the wording of a document when you no longer have the original Word file.",
      "Turn a scanned page into text you can copy and correct, using OCR.",
      "Reuse a simple table or list from a PDF in another document.",
    ],
    tips: [
      "Try Editable text first for PDFs that let you select text with the mouse; use OCR only for scans.",
      "For OCR, choose the language that matches the document and proofread names and numbers.",
      "Convert only the pages you need to keep processing fast.",
    ],
    limitations: [
      "The Word layout is rebuilt, so complex columns, borderless tables, merged cells, charts and exact colors may not match the PDF.",
      "OCR can make mistakes, especially with poor scans, small print or handwriting.",
      "Some older fonts store text in a way that does not convert to readable text; OCR or page images may work better.",
      "The first OCR run may download language data.",
    ],
    faqs: [
      {
        q: "How do I convert a PDF to Word?",
        a: "Choose a PDF, pick Editable text, Scanned PDF (OCR) or Page images, select the pages, then convert and download the DOCX.",
      },
      {
        q: "Will the Word file look exactly like the PDF?",
        a: "Not always. The document is rebuilt from the text and shapes the tool can read, so complex layouts can differ. Compare the result with your PDF.",
      },
      {
        q: "Can I convert a scanned PDF?",
        a: "Yes. Choose Scanned PDF (OCR) and select the language of the text. Accuracy depends on scan quality.",
      },
      {
        q: "Which languages does OCR support?",
        a: "The list includes English, Tamil, Arabic, Hindi, Urdu and many others. Pick the one that matches your document.",
      },
      {
        q: "When should I choose Page images?",
        a: "Choose it when the exact look of each page matters more than editing. The text in the Word file will not be editable.",
      },
      {
        q: "Is my PDF uploaded?",
        a: "No. Conversion and OCR run in your browser. OCR may download language data the first time you use it.",
      },
    ],
  },
  {
    id: "merge-pdf",
    title: "Merge PDF",
    href: "/merge-pdf",
    category: "organize",
    short: "Combine several PDFs into one document in exactly the order you want.",
    points: [
      "Drag and drop ordering",
      "Choose pages from each file",
      "Sort A–Z or reverse the list",
    ],
    keywords: [
      "merge pdf files online",
      "merge pdf online free",
      "combine pdf files",
      "combine pdfs into one",
      "pdf merger",
      "join pdf files",
      "merge pdf without upload",
      "select pages from pdf and merge",
    ],
    icon: Files,
    iconColor: "text-red-500",
    cardBg: "bg-red-50 hover:bg-red-100 border-red-200",
    badge: "Advanced",
    seoTitle: "Merge PDF Files Online – Combine and Reorder PDFs",
    seoDescription:
      "Combine several PDFs into one in your browser. Reorder files, choose pages from each, and download a new PDF; files are not uploaded to our server.",
    intro:
      "This tool joins several PDF files into one new PDF. You decide the order of the files and which pages of each file to include, and you can check pages in thumbnails before merging.",
    useCases: [
      "Assemble an application or claim from separate forms and supporting documents.",
      "Join scanned pages that were saved as separate files.",
      "Combine monthly invoices or reports into one document for filing.",
    ],
    tips: [
      "Use the page range box to leave out cover sheets or blank pages from a file.",
      "Sort by name when your files are numbered, then adjust the order by hand.",
      "Open the merged file and scroll through it before you share it.",
    ],
    limitations: [
      "Password-protected PDFs cannot be merged by this tool.",
      "Features such as bookmarks, links and form fields may not carry over to the merged file.",
      "Very large files can use a lot of browser memory; merge in smaller groups if the page slows down.",
    ],
    faqs: [
      {
        q: "How do I merge PDF files?",
        a: "Add two or more PDFs, put them in the order you want, choose the pages to include, then merge and download the new PDF.",
      },
      {
        q: "Can I use only some pages of a file?",
        a: "Yes. Open a file to see its pages and select the ones you want, or type a range such as 1-3, 5.",
      },
      {
        q: "How do I change the order?",
        a: "Drag files to a new position, use the move buttons, or sort A–Z, Z–A or reverse the list.",
      },
      {
        q: "Will bookmarks and links still work?",
        a: "They may not be kept. Check the merged PDF if you rely on them.",
      },
      {
        q: "Why can't I merge my file?",
        a: "The PDF may be damaged or password-protected. Remove the password in the program that created it and try again.",
      },
      {
        q: "Are my files uploaded?",
        a: "No. The merge happens in your browser, and the files are not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "split-pdf",
    title: "Split PDF",
    href: "/split-pdf",
    category: "organize",
    short: "Extract pages, delete pages, or cut a PDF into several smaller files.",
    points: [
      "Extract, delete, ranges or every N pages",
      "Preview of the files before creating",
      "Results delivered as a ZIP",
    ],
    keywords: [
      "split pdf online",
      "split pdf online free",
      "extract pages from pdf",
      "pdf splitter",
      "separate pdf pages",
      "extract pdf pages online",
      "remove pages from pdf",
      "split pdf into multiple files",
      "split pdf by page range",
    ],
    icon: Scissors,
    iconColor: "text-blue-500",
    cardBg: "bg-blue-50 hover:bg-blue-100 border-blue-200",
    badge: "Advanced",
    seoTitle: "Split PDF Online – Extract or Remove PDF Pages",
    seoDescription:
      "Extract pages, delete pages, split by ranges or every N pages in your browser. Preview the output before creating it; files are not uploaded to our server.",
    intro:
      "This tool creates new PDFs from parts of an existing one. It can extract chosen pages, delete pages and keep the rest, split by page ranges you type, or cut the file into equal groups of pages.",
    useCases: [
      "Send only the relevant pages of a long document.",
      "Separate a combined scan into one file per document.",
      "Remove a page with information you do not want to share.",
    ],
    tips: [
      "In ranges mode, a list such as 1-3, 4-6, 8 creates three separate PDFs.",
      "Check the output list before creating files to confirm each part and its page count.",
      "Several output files are downloaded together as a ZIP.",
    ],
    limitations: [
      "Password-protected PDFs cannot be split by this tool.",
      "Bookmarks, links and form fields may not carry over to the new files.",
      "You cannot delete every page; at least one page must remain.",
    ],
    faqs: [
      {
        q: "How do I split a PDF?",
        a: "Choose a PDF, pick Extract, Delete, Split by ranges or Split every N pages, set the pages, then create and download the files.",
      },
      {
        q: "How do I extract specific pages?",
        a: "Choose Extract pages, then click thumbnails or type a range such as 1-3, 5.",
      },
      {
        q: "How do I remove pages?",
        a: "Choose Delete pages, select the pages to remove, and save the remaining pages as a new PDF.",
      },
      {
        q: "What does Split every N pages do?",
        a: "It divides the PDF into equal groups. The last file may be shorter if the page count does not divide evenly.",
      },
      {
        q: "How are several files delivered?",
        a: "Multiple PDFs are packaged in one ZIP file.",
      },
      {
        q: "Are my files uploaded?",
        a: "No. The PDF is split in your browser, and the file is not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "rotate-pdf",
    title: "Rotate PDF",
    href: "/rotate-pdf",
    category: "organize",
    short: "Fix sideways or upside-down pages one by one or all at once.",
    points: [
      "Per-page rotate with live preview",
      "Rotate odd, even or selected pages",
      "Remove pages in the same step",
    ],
    keywords: [
      "rotate pdf pages",
      "rotate pdf online free",
      "rotate pdf pages online",
      "fix sideways pdf",
      "turn pdf pages",
      "change pdf page orientation",
      "rotate scanned pdf",
      "pdf rotator",
      "delete pages from pdf",
    ],
    icon: RotateCw,
    iconColor: "text-teal-500",
    cardBg: "bg-teal-50 hover:bg-teal-100 border-teal-200",
    badge: "Advanced",
    seoTitle: "Rotate PDF Pages Online – Fix Sideways or Upside-Down Pages",
    seoDescription:
      "Rotate single, selected, odd or even PDF pages and remove pages you do not need, in your browser. Your file is not uploaded to our server.",
    intro:
      "This tool turns pages of a PDF the right way up. You can rotate one page, a selection, or all, odd or even pages, check each page in the thumbnails, and remove pages in the same step.",
    useCases: [
      "Correct a scan that came out sideways or upside down.",
      "Fix every second page when a double-sided scan flipped alternate pages.",
      "Turn one landscape page in a portrait document.",
    ],
    tips: [
      "Use the odd or even buttons for alternate-page problems.",
      "Check the rotated and removed counts before you create the file.",
      "Test the downloaded PDF in the program where it will be used.",
    ],
    limitations: [
      "Some PDF viewers ignore page rotation settings, so check the result where you will use it.",
      "Password-protected PDFs cannot be changed by this tool.",
    ],
    faqs: [
      {
        q: "How do I rotate PDF pages?",
        a: "Choose a PDF, rotate pages with the buttons under each thumbnail or select several pages, then apply the changes and download.",
      },
      {
        q: "Can I rotate only some pages?",
        a: "Yes. Select pages, then rotate them left or right together, or use the odd and even buttons.",
      },
      {
        q: "Can I rotate a page by 180 degrees?",
        a: "Yes. Use the All 180° button, or rotate a page twice in the same direction.",
      },
      {
        q: "Does rotating reduce quality?",
        a: "No. The tool changes the page rotation setting and does not redraw the page content.",
      },
      {
        q: "Can I remove pages at the same time?",
        a: "Yes. Remove pages you do not need; you can restore them until you create the file.",
      },
      {
        q: "Are my files uploaded?",
        a: "No. The PDF is changed in your browser, and the file is not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "edit-pdf",
    title: "Edit PDF",
    href: "/edit-pdf",
    category: "edit",
    short: "Edit text, add text, highlight, draw, whiteout and insert images in your PDF.",
    points: [
      "Click existing text to edit it",
      "Any language for new text",
      "Optional flatten when saving",
    ],
    keywords: [
      "edit pdf online",
      "edit pdf text online",
      "add text to pdf",
      "pdf editor online",
      "highlight pdf online",
      "whiteout pdf",
      "add image to pdf",
      "pdf editor no upload",
    ],
    icon: Type,
    iconColor: "text-orange-500",
    cardBg: "bg-orange-50 hover:bg-orange-100 border-orange-200",
    badge: "Advanced",
    seoTitle: "Edit PDF Online – Add Text, Highlights, Images and Drawings",
    seoDescription:
      "Edit text, add text, highlight, draw, whiteout and insert images in a PDF in your browser. The file is not uploaded to our server.",
    intro:
      "This tool lets you make changes to a PDF in your browser: edit existing text, add new text, highlight, draw, cover content with a whiteout box and place images. How well existing text can be edited depends on how the PDF stores it.",
    useCases: [
      "Add a name, date or short note to a form.",
      "Highlight or mark up a document for review.",
      "Correct a small typo in a simple text PDF.",
    ],
    tips: [
      "Zoom in and check each change before saving.",
      "Use the Add text tool with the Unicode font option for languages such as Tamil or Arabic.",
      "Keep your original PDF and save the edited file under a new name.",
    ],
    limitations: [
      "Editing existing text works best on PDFs with simple selectable text; results can differ with fonts and complex layouts.",
      "A whiteout box covers content visually. Do not assume the covered text is removed; open the saved file and try to search or select it to confirm.",
      "Password-protected PDFs cannot be edited by this tool.",
    ],
    faqs: [
      {
        q: "Can I edit existing text in a PDF?",
        a: "Often yes. Choose Edit text and click a line of text. Results depend on how the PDF stores its text and fonts.",
      },
      {
        q: "Can I add Tamil or Arabic text?",
        a: "Yes. Use the Add text tool and select the Unicode font option.",
      },
      {
        q: "Does whiteout permanently remove text?",
        a: "Whiteout covers content. If you enable the flatten option when saving, check the saved PDF by searching and selecting text to confirm that the covered text is gone.",
      },
      {
        q: "Can I add images?",
        a: "Yes. You can insert images and place them on the page.",
      },
      {
        q: "Are my files uploaded?",
        a: "No. The PDF is opened and edited in your browser, and the file is not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "image-sheet",
    title: "Image Sheet Maker",
    href: "/image-sheet",
    category: "edit",
    short: "Repeat one image or a single-page PDF 2, 4, 8 or any number of times on an A4 sheet, or fill a page with passport-size photos.",
    points: [
      "Copies per sheet, custom grid or fixed photo size",
      "A4, Letter and other paper sizes with margins and cut lines",
      "Save as PDF, PNG or JPG at up to 600 DPI",
    ],
    keywords: [
      "image sheet maker",
      "repeat image on a4 page",
      "passport photo sheet maker",
      "photo grid pdf",
      "multiple copies of image on one page",
      "print photo sheet online",
      "photo layout for printing",
      "id photo sheet",
    ],
    icon: LayoutGrid,
    iconColor: "text-cyan-500",
    cardBg: "bg-cyan-50 hover:bg-cyan-100 border-cyan-200",
    badge: "Advanced",
    seoTitle: "Print Image Copies on a PDF Sheet – Photo Sheet Maker",
    seoDescription:
      "Repeat one image on a printable sheet, set a grid or a fixed photo size such as 35 x 45 mm, and save a PDF, PNG or JPG in your browser. Not an images-to-PDF merger.",
    intro:
      "This tool repeats one image, or one PDF page, across a printable sheet. It is meant for several identical prints on one page, such as small photos, labels or cards. To combine different images into one PDF, use the JPG to PDF tool.",
    useCases: [
      "Print several small photos on one sheet of photo paper.",
      "Lay out labels, cards or stickers with cut lines.",
      "Fill a page with copies of the same artwork.",
    ],
    tips: [
      "Print at Actual size or 100% so the copies keep their exact size, and measure a test print first.",
      "Watch the estimated print resolution; below about 150 DPI the image may look blurry.",
      "Increase the margin if your printer cuts off the edges.",
    ],
    limitations: [
      "It uses one image per sheet design; it does not place different images on the same sheet.",
      "Photo size presets only set the box size. They do not check any official photo requirements.",
      "PNG and JPG downloads contain the first sheet only; choose PDF to get every sheet.",
    ],
    faqs: [
      {
        q: "How do I put several copies of one image on a page?",
        a: "Choose a file, pick Copies per sheet or a grid, set the paper size, check the preview and create the PDF.",
      },
      {
        q: "Can I combine different images into one PDF?",
        a: "Not with this tool. Use the JPG to PDF tool to place different images on separate pages.",
      },
      {
        q: "Can I make a passport-style photo sheet?",
        a: "You can choose a fixed photo size and add cut lines. Check the requirements of the organisation that will receive the photo yourself, because the tool does not verify them.",
      },
      {
        q: "Which files can I use?",
        a: "JPG, PNG, WebP and other image types your browser can open, or a PDF with exactly one page.",
      },
      {
        q: "Why do my printed copies look the wrong size?",
        a: "The print dialog may be set to fit the page. Choose Actual size or 100%.",
      },
      {
        q: "Is my image uploaded?",
        a: "No. The sheet is created in your browser, and the file is not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "watermark-pdf",
    title: "Add Watermark",
    href: "/watermark-pdf",
    category: "edit",
    short: "Stamp text or a logo on your pages with a live preview before you apply it.",
    points: [
      "Text or image watermarks",
      "Opacity, rotation and tile mode",
      "Apply to all, odd, even or chosen pages",
    ],
    keywords: [
      "add watermark to pdf",
      "add watermark to pdf online free",
      "pdf watermark generator",
      "text watermark pdf",
      "image watermark pdf",
      "confidential pdf watermark",
      "draft pdf watermark",
      "logo watermark pdf",
      "watermark pdf without upload",
    ],
    icon: Stamp,
    iconColor: "text-indigo-500",
    cardBg: "bg-indigo-50 hover:bg-indigo-100 border-indigo-200",
    badge: "Advanced",
    seoTitle: "Add a Watermark to PDF Online – Text or Image",
    seoDescription:
      "Add a visible text or image watermark to selected PDF pages in your browser. Set position, opacity and rotation; the file is not uploaded to our server.",
    intro:
      "This tool adds a visible mark, either text or a PNG/JPG image, to chosen pages of a copy of your PDF. You control the position, opacity and rotation, and you can repeat the mark across the page.",
    useCases: [
      "Mark a document as DRAFT, COPY or CONFIDENTIAL.",
      "Add a company logo to a proposal or report.",
      "Show the page number or date on each page with the text tokens.",
    ],
    tips: [
      "Lower the opacity so the page text stays readable.",
      "Use a small size and an edge position for logos, and the center for status labels.",
      "Leave a cover page unmarked by choosing a custom page range.",
    ],
    limitations: [
      "A watermark is a visible mark. It does not encrypt the file or stop anyone from copying or removing it.",
      "The built-in fonts support basic Latin characters only; use an image watermark for other scripts.",
      "Password-protected PDFs cannot be changed by this tool.",
    ],
    faqs: [
      {
        q: "How do I add a watermark to a PDF?",
        a: "Choose a PDF, create a text or image watermark, set its position, opacity and rotation, choose the pages, then apply and download.",
      },
      {
        q: "Can I use my logo?",
        a: "Yes. Select a PNG or JPG that you have the right to use. A PNG with a transparent background usually looks best.",
      },
      {
        q: "Can I repeat the watermark across the page?",
        a: "Yes. Turn on tiling. If the settings would create too many copies, a single mark is used, so increase the size or spacing.",
      },
      {
        q: "Does a watermark protect my document?",
        a: "No. It is only a visible mark and can be removed. Do not rely on it as the only protection for sensitive documents.",
      },
      {
        q: "Why are some letters missing?",
        a: "The built-in PDF fonts skip characters outside basic Latin. Use an image of the text instead.",
      },
      {
        q: "Is my PDF uploaded?",
        a: "No. The watermark is added in your browser, and the file is not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "page-numbers",
    title: "Add Page Numbers",
    href: "/page-numbers",
    category: "edit",
    short: "Number your pages with the position, style and format you need.",
    points: [
      "Six positions and roman numerals",
      "Formats like Page 1 of N",
      "Skip the cover or number a range",
    ],
    keywords: [
      "add page numbers to pdf",
      "add page numbers to pdf online free",
      "pdf page number generator",
      "number pdf pages",
      "insert page numbers in pdf",
      "pdf page numbering tool",
      "add footer page numbers pdf",
      "skip cover page numbering",
    ],
    icon: Hash,
    iconColor: "text-pink-500",
    cardBg: "bg-pink-50 hover:bg-pink-100 border-pink-200",
    badge: "Advanced",
    seoTitle: "Add Page Numbers to PDF Online – Choose Position and Format",
    seoDescription:
      "Add page numbers to a PDF in your browser. Choose the position, format, start number and pages; the file is not uploaded to our server.",
    intro:
      "This tool prints page numbers onto the pages of a copy of your PDF. You choose where the number appears, the format, the starting number and which pages to number, for example skipping the cover.",
    useCases: [
      "Number a report, thesis or set of scanned pages.",
      "Start numbering after a cover page or table of contents.",
      "Use Roman numerals for front matter in a separate run.",
    ],
    tips: [
      "Enable Skip the first page when you have a cover page.",
      "Pick a position that does not collide with existing footers or headers.",
      "Open the result and check a few pages with different layouts.",
    ],
    limitations: [
      "Numbers are drawn on top of the existing page, so they can overlap content near the margin.",
      "Password-protected PDFs cannot be changed by this tool.",
    ],
    faqs: [
      {
        q: "How do I add page numbers to a PDF?",
        a: "Choose a PDF, set the position, format and starting number, choose the pages, then apply and download the PDF.",
      },
      {
        q: "Can I skip the cover page?",
        a: "Yes. Enable Skip the first page, or enter a custom page range to number only some pages.",
      },
      {
        q: "Can I start from a number other than 1?",
        a: "Yes. Set the starting number for the first numbered page.",
      },
      {
        q: "Can I use Roman numerals or letters?",
        a: "Yes. You can use Arabic numbers, lowercase or uppercase Roman numerals, and lowercase or uppercase letters.",
      },
      {
        q: "Why does a number overlap my text?",
        a: "The number is placed over the page. Choose another position or margin, then check the result.",
      },
      {
        q: "Is my PDF uploaded?",
        a: "No. Page numbers are added in your browser, and the file is not sent to our server for this tool.",
      },
    ],
  },
  {
    id: "compress-pdf",
    title: "Compress PDF",
    href: "/compress-pdf",
    category: "optimize",
    short: "Optimize a PDF to reduce its size where possible, for easier email, upload and sharing.",
    points: [
      "Optimizes the PDF file structure",
      "Runs in your browser",
      "No sign-up needed",
    ],
    keywords: [
      "compress pdf online",
      "compress pdf",
      "reduce pdf file size",
      "make pdf smaller",
      "pdf compressor",
      "compress pdf for email",
      "shrink pdf file",
    ],
    icon: Minimize2,
    iconColor: "text-green-500",
    cardBg: "bg-green-50 hover:bg-green-100 border-green-200",
    seoTitle: "Compress PDF Online – Optimize PDF Structure to Reduce Size",
    seoDescription:
      "Optimize a PDF in your browser to reduce its size where possible. Results vary, and image-heavy files may shrink very little. Not uploaded to our server.",
    intro:
      "This tool optimizes the internal structure of a PDF to make it smaller where it can. It does not recompress the images inside, so the pages look the same, but files full of photos or scans may not get much smaller.",
    useCases: [
      "Try to bring a PDF closer to an email attachment limit.",
      "Prepare a file for an upload form that has a size limit.",
      "Tidy a PDF that has extra internal data from repeated editing.",
    ],
    tips: [
      "Compare the new size with the original before you use the file.",
      "If the file barely shrinks, it is probably mostly images; try a tool that lowers image quality if you can accept that.",
      "Keep the original until you have checked the compressed PDF.",
    ],
    limitations: [
      "A smaller file is not guaranteed; some PDFs are already well optimized.",
      "Because images are not recompressed, scanned or photo-heavy PDFs may change very little.",
      "Password-protected PDFs cannot be processed by this tool.",
    ],
    faqs: [
      {
        q: "How much smaller will my PDF get?",
        a: "It varies. Files with a lot of internal overhead shrink the most, while PDFs full of photos or scans may change very little.",
      },
      {
        q: "Will compressing lower the quality?",
        a: "The tool does not recompress images, so the pages look the same. The trade-off is that image-heavy files may not get much smaller.",
      },
      {
        q: "Why did my file not get smaller?",
        a: "It may already be optimized, or it may be mostly images, which this tool leaves unchanged.",
      },
      {
        q: "Is my file uploaded?",
        a: "No. Compression runs in your browser, and the file is not sent to our server for this tool.",
      },
    ],
  },
];
