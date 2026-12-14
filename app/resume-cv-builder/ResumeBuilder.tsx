"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import {
    AlertTriangle,
    ArrowDown,
    ArrowUp,
    Check,
    CheckCircle2,
    Copy,
    Download,
    FileText,
    ImagePlus,
    Plus,
    Sparkles,
    Target,
    Trash2,
} from "lucide-react";
import DesignDrawer from "@/components/DesignDrawer";
import { downloadFile, fileStem, localDraft, readCertificateImage } from "@/lib/certificate-browser";
import {
    blankEntry,
    blankResume,
    MAX_RESUME_ENTRIES,
    parseResume,
    resumeLines,
    resumeText,
    RESUME_SECTIONS,
    RESUME_TEMPLATES,
    SECTION_KEYS,
    templateFor,
    type Resume,
    type ResumeEntry,
    type ResumeLine,
    type ResumeSection,
} from "@/lib/resume";
import { buildResumePdf, printableInStandardFonts, printResume, RESUME_PRINT } from "@/lib/resume-pdf";

const btn =
    "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const field = "mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900";
const panel = "space-y-3 rounded-xl border border-gray-200 bg-white p-4";
const draftKey = "resume-cv-builder";

const ACTION_VERBS = [
    "Led",
    "Engineered",
    "Reduced",
    "Increased",
    "Automated",
    "Delivered",
    "Designed",
    "Optimized",
    "Launched",
    "Managed",
] as const;

const ROLE_SAMPLES: Record<string, { label: string; build: () => Resume }> = {
    engineer: {
        label: "Software Engineer",
        build: () => {
            const base = blankResume();
            return {
                ...base,
                name: "Jordan Patel",
                headline: "Senior Full-Stack Software Engineer",
                email: "jordan.patel@example.com",
                phone: "+1 512 555 0194",
                location: "Austin, TX",
                website: "https://linkedin.com/in/jordanpatel",
                summary:
                    "Full-stack engineer with 6+ years building high-traffic TypeScript, React, and Node.js web platforms. Focused on performance optimization, clean architecture, and reliable CI/CD delivery.",
                skills: "TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, AWS, REST APIs, GraphQL, Git",
                languages: "English (Native), Spanish (Conversational)",
                sections: {
                    ...base.sections,
                    experience: [
                        {
                            ...blankEntry("eng-exp-1"),
                            title: "Senior Software Engineer",
                            organization: "CloudScale Systems",
                            dates: "2022 – Present",
                            details:
                                "Engineered a React and Next.js analytics dashboard serving 85,000+ monthly active users.\nReduced API p95 latency by 42% through PostgreSQL query indexing and Redis caching.\nMentored 4 junior developers and established automated end-to-end testing in CI.",
                        },
                        {
                            ...blankEntry("eng-exp-2"),
                            title: "Software Developer",
                            organization: "BrightPath Digital",
                            dates: "2019 – 2022",
                            details:
                                "Delivered 12+ client web applications using TypeScript, Node.js, and Tailwind CSS.\nAutomated invoice and PDF report generation, saving operations teams 15 hours per week.",
                        },
                    ],
                    education: [
                        {
                            ...blankEntry("eng-edu-1"),
                            title: "B.S. in Computer Science",
                            organization: "University of Texas",
                            dates: "2015 – 2019",
                            details: "Graduated with Honors · Focus on Distributed Systems and Databases.",
                        },
                    ],
                    projects: [
                        {
                            ...blankEntry("eng-proj-1"),
                            title: "OpenPDF Browser Toolkit",
                            organization: "Open Source",
                            dates: "2024",
                            details: "Built privacy-first browser PDF utilities processing 100% of files client-side.",
                        },
                    ],
                },
            };
        },
    },
    designer: {
        label: "Product Designer",
        build: () => {
            const base = blankResume();
            return {
                ...base,
                name: "Alex Morgan",
                headline: "Senior Product Designer",
                email: "alex.morgan@example.com",
                phone: "+44 20 7946 0912",
                location: "London, UK",
                website: "https://alexmorgan.design",
                summary:
                    "Product designer with 6 years of experience creating accessible web and mobile experiences. Skilled in user research, design systems, and conversion-focused interaction design.",
                skills: "Figma, Design Systems, User Research, Prototyping, Accessibility (WCAG), Usability Testing, HTML/CSS",
                languages: "English (Fluent)",
                sections: {
                    ...base.sections,
                    experience: [
                        {
                            ...blankEntry("des-exp-1"),
                            title: "Senior Product Designer",
                            organization: "Northline Studio",
                            dates: "2021 – Present",
                            details:
                                "Led onboarding research and redesigned the signup flow, increasing activation by 28%.\nBuilt a shared Figma component library adopted across 3 product squads.",
                        },
                    ],
                    education: [
                        {
                            ...blankEntry("des-edu-1"),
                            title: "B.A. in Interaction Design",
                            organization: "Hawthorn University",
                            dates: "2018",
                            details: "",
                        },
                    ],
                },
            };
        },
    },
    finance: {
        label: "Accountant / Ops",
        build: () => {
            const base = blankResume();
            return {
                ...base,
                name: "Nadia Rahman",
                headline: "Financial Operations & Accounting Specialist",
                email: "nadia.rahman@example.com",
                phone: "+94 77 555 0142",
                location: "Colombo, Sri Lanka",
                website: "https://linkedin.com/in/nadiarahman",
                summary:
                    "Detail-oriented accounting specialist with 5+ years managing multi-currency invoicing, monthly reconciliations, tax compliance, and ERP reporting for SMEs.",
                skills: "Financial Reporting, GST/VAT Filing, QuickBooks, Xero, Excel Modeling, Accounts Payable, Auditing, Budgeting",
                languages: "English (Fluent), Tamil (Native)",
                sections: {
                    ...base.sections,
                    experience: [
                        {
                            ...blankEntry("fin-exp-1"),
                            title: "Senior Accounts Executive",
                            organization: "Harborview Trading Ltd.",
                            dates: "2021 – Present",
                            details:
                                "Managed monthly close and reconciliation for $4.2M in annual revenue with 100% on-time tax filings.\nReduced invoice processing turnaround time by 35% by standardizing digital billing templates.",
                        },
                    ],
                    education: [
                        {
                            ...blankEntry("fin-edu-1"),
                            title: "B.B.A. in Accounting & Finance",
                            organization: "University of Colombo",
                            dates: "2016 – 2020",
                            details: "",
                        },
                    ],
                },
            };
        },
    },
};

const sampleLines = resumeLines(ROLE_SAMPLES.designer.build());

const STOP_WORDS = new Set([
    "the", "and", "for", "with", "that", "this", "from", "your", "will", "have", "are", "you", "our", "who",
    "work", "working", "team", "role", "job", "about", "years", "experience", "skills", "ability", "strong",
    "including", "such", "into", "their", "they", "more", "other", "using", "across", "must", "should", "preferred",
    "required", "plus", "good", "great", "new", "all", "can", "not", "but", "has", "was", "were", "been", "being",
]);

function evaluateAts(resume: Resume, plainText: string) {
    const checks: { label: string; ok: boolean; tip: string; points: number }[] = [];
    const hasContact = Boolean(resume.name.trim() && resume.email.trim() && (resume.phone.trim() || resume.location.trim()));
    checks.push({
        label: "Complete contact header",
        ok: hasContact,
        tip: "Include your full name, email, and phone or city.",
        points: 15,
    });

    const summaryLen = resume.summary.trim().length;
    checks.push({
        label: "Concise professional summary",
        ok: summaryLen >= 60 && summaryLen <= 500,
        tip: "Write a 2–4 sentence summary (60–500 characters) highlighting your role and impact.",
        points: 15,
    });

    const skillsList = resume.skills
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    checks.push({
        label: `Skills listed (${skillsList.length})`,
        ok: skillsList.length >= 5,
        tip: "Add at least 5 relevant hard skills separated by commas for ATS keyword matching.",
        points: 15,
    });

    const expEntries = resume.sections.experience.filter((e) => e.title.trim() || e.organization.trim());
    checks.push({
        label: `Work experience (${expEntries.length} ${expEntries.length === 1 ? "role" : "roles"})`,
        ok: expEntries.length >= 1,
        tip: "Add at least one experience or internship entry with bullet highlights.",
        points: 20,
    });

    const allDetails = Object.values(resume.sections)
        .flat()
        .map((e) => e.details)
        .join("\n");
    const hasMetrics = /\b\d+(?:\.\d+)?(?:\+|%|x|k|m|b|\$)?\b/i.test(allDetails);
    checks.push({
        label: "Measurable impact / numbers",
        ok: hasMetrics,
        tip: "Include metrics in your bullets (e.g., 'Reduced load time by 35%' or 'Managed 12 clients').",
        points: 15,
    });

    const hasEducation = resume.sections.education.some((e) => e.title.trim() || e.organization.trim());
    checks.push({
        label: "Education section included",
        ok: hasEducation,
        tip: "Add your degree, diploma, or relevant certification.",
        points: 10,
    });

    const words = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;
    const goodLength = words >= 150 && words <= 850;
    checks.push({
        label: `Optimal length (${words} words)`,
        ok: goodLength,
        tip: "Aim for 200–750 words (roughly 1 to 2 clean pages).",
        points: 10,
    });

    const score = checks.reduce((sum, c) => sum + (c.ok ? c.points : 0), 0);
    return { score, checks, words };
}

function matchJobKeywords(resumePlainText: string, jobDescription: string) {
    const jd = jobDescription.trim();
    if (!jd) return null;
    const resumeLower = resumePlainText.toLowerCase();
    const freq = new Map<string, number>();
    for (const token of jd.toLowerCase().match(/[a-z][a-z0-9+#.-]{2,}/g) ?? []) {
        const clean = token.replace(/\.+$/, "");
        if (clean.length < 3 || STOP_WORDS.has(clean)) continue;
        freq.set(clean, (freq.get(clean) ?? 0) + 1);
    }
    const topKeywords = [...freq.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 24)
        .map(([word]) => word);

    const matched: string[] = [];
    const missing: string[] = [];
    for (const kw of topKeywords) {
        if (resumeLower.includes(kw)) matched.push(kw);
        else missing.push(kw);
    }
    const pct = topKeywords.length ? Math.round((matched.length / topKeywords.length) * 100) : 0;
    return { matched, missing, pct };
}

function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="block min-w-0 text-sm font-semibold text-gray-800">
            {label}
            {children}
        </label>
    );
}

function Text({
    label,
    value,
    change,
    type = "text",
}: {
    label: string;
    value: string;
    change: (value: string) => void;
    type?: string;
}) {
    return (
        <Field label={label}>
            <input
                className={field}
                type={type}
                maxLength={180}
                dir="auto"
                value={value}
                onChange={(event) => change(event.target.value)}
            />
        </Field>
    );
}

function Area({
    label,
    value,
    change,
    max,
}: {
    label: string;
    value: string;
    change: (value: string) => void;
    max: number;
}) {
    return (
        <Field label={label}>
            <textarea
                className={field}
                rows={4}
                maxLength={max}
                dir="auto"
                value={value}
                onChange={(event) => change(event.target.value)}
            />
        </Field>
    );
}

function ResumeDocument({
    template,
    lines,
    photo,
    previewRef,
    miniature = false,
}: {
    template: (typeof RESUME_TEMPLATES)[number];
    lines: ResumeLine[];
    photo?: string;
    previewRef?: Ref<HTMLDivElement>;
    miniature?: boolean;
}) {
    return (
        <div
            ref={previewRef}
            className={`resume-document ${miniature ? "resume-mini" : ""}`}
            data-font={template.font}
            data-divider={template.divider}
            data-header={template.header}
            data-photo={photo ? true : undefined}
            style={
                {
                    "--accent": template.accent,
                    "--spacing": template.spacing,
                    "--name-size": template.nameSize,
                } as CSSProperties
            }
        >
            {photo && (
                // User-provided data URLs stay in the local editor.
                // eslint-disable-next-line @next/next/no-img-element
                <img className="resume-photo" src={photo} alt="" />
            )}
            {lines.map(({ style, text }, index) => {
                const label = <bdi>{text}</bdi>;
                if (style === "section")
                    return (
                        <h3 className="resume-section" key={index}>
                            {label}
                        </h3>
                    );
                return (
                    <p className={`resume-${style}`} key={index}>
                        {style === "bullet" && "- "}
                        {label}
                    </p>
                );
            })}
        </div>
    );
}

function TemplateCard({
    template,
    active,
    choose,
}: {
    template: (typeof RESUME_TEMPLATES)[number];
    active: boolean;
    choose: () => void;
}) {
    return (
        <button
            type="button"
            aria-pressed={active}
            className={`min-w-0 overflow-hidden rounded-xl border bg-white text-left hover:border-red-500 ${
                active ? "border-red-700 ring-1 ring-red-700" : "border-gray-200"
            }`}
            onClick={choose}
        >
            <div className="bg-slate-100 p-2.5" aria-hidden="true">
                <div className="mx-auto aspect-[595/842] max-w-40 overflow-hidden rounded-sm border border-slate-200 bg-white p-3 shadow-sm">
                    <ResumeDocument template={template} lines={sampleLines} miniature />
                </div>
            </div>
            <span className="flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-gray-800">
                {template.name}
                {active && <Check size={15} className="shrink-0 text-red-700" aria-hidden="true" />}
            </span>
        </button>
    );
}

export default function ResumeBuilder() {
    const [resume, setResume] = useState(blankResume);
    const [loaded, setLoaded] = useState(false);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [storage, setStorage] = useState("");
    const [tab, setTab] = useState<"profile" | "sections" | "ats">("profile");
    const [jobDesc, setJobDesc] = useState("");
    const [pdf, setPdf] = useState<{ url: string; source: Resume }>();
    const documentRef = useRef<HTMLDivElement>(null);

    const template = templateFor(resume);
    const lines = resumeLines(resume);
    const plainText = useMemo(() => resumeText(resume), [resume]);
    const ats = useMemo(() => evaluateAts(resume, plainText), [resume, plainText]);
    const keywordMatch = useMemo(() => matchJobKeywords(plainText, jobDesc), [plainText, jobDesc]);
    const direct = printableInStandardFonts(resume);
    const showPdf = pdf?.source === resume;

    useEffect(() => {
        let active = true;
        localDraft(undefined, draftKey)
            .then((value) => {
                if (active && value) setResume(parseResume(value));
            })
            .catch(() => {
                if (active) setStorage("Local draft could not be opened.");
            })
            .finally(() => {
                if (active) setLoaded(true);
            });
        return () => {
            active = false;
        };
    }, []);
    useEffect(() => {
        if (!loaded) return;
        let active = true;
        localDraft(resume, draftKey)
            .then(() => {
                if (active) setStorage("Draft auto-saved on this device.");
            })
            .catch(() => {
                if (active) setStorage("Draft storage is unavailable. Save a project file to keep your edits.");
            });
        return () => {
            active = false;
        };
    }, [loaded, resume]);
    useEffect(
        () => () => {
            if (pdf) URL.revokeObjectURL(pdf.url);
        },
        [pdf]
    );

    function edit(patch: Partial<Resume>) {
        setPdf(undefined);
        setResume((value) => ({ ...value, ...patch }));
        setNotice("");
    }

    function updateSection(section: ResumeSection, entries: ResumeEntry[]) {
        edit({ sections: { ...resume.sections, [section]: entries } });
    }

    function patchEntry(section: ResumeSection, id: string, patch: Partial<ResumeEntry>) {
        updateSection(
            section,
            resume.sections[section].map((entry) => (entry.id === id ? { ...entry, ...patch } : entry))
        );
    }

    function reorder<T>(values: T[], index: number, offset: number) {
        const result = [...values];
        [result[index], result[index + offset]] = [result[index + offset], result[index]];
        return result;
    }

    async function loadFile(file: File, mode: "project" | "photo") {
        setBusy(true);
        try {
            if (mode === "photo") {
                const { src } = await readCertificateImage(file);
                edit({ photo: src });
                setNotice("Photo added. Enable it below when you need a version with a photo.");
            } else {
                if (file.size > 7_000_000) throw new Error("Choose a resume project under 7 MB.");
                edit(parseResume(JSON.parse(await file.text())));
                setNotice("Resume project opened.");
            }
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "Could not open that file.");
        } finally {
            setBusy(false);
        }
    }

    async function exportFile(action: "pdf" | "preview" | "docx" | "text" | "copy" | "project") {
        setBusy(true);
        setNotice("");
        const name = fileStem(resume.name || "resume");
        try {
            if (action === "project") {
                downloadFile(new Blob([JSON.stringify(resume, null, 2)], { type: "application/json" }), `${name}.resume.json`);
            } else if (action === "text") {
                downloadFile(new Blob([plainText], { type: "text/plain;charset=utf-8" }), `${name}.txt`);
            } else if (action === "copy") {
                await navigator.clipboard.writeText(plainText);
                setNotice("Plain-text resume copied to clipboard.");
                return;
            } else if (action === "docx") {
                const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
                const paragraphs = lines.map((line) => {
                    if (line.style === "name") {
                        return new Paragraph({
                            heading: HeadingLevel.TITLE,
                            children: [new TextRun({ text: line.text, bold: true })],
                        });
                    }
                    if (line.style === "section") {
                        return new Paragraph({
                            heading: HeadingLevel.HEADING_2,
                            spacing: { before: 220, after: 80 },
                            children: [new TextRun({ text: line.text.toUpperCase(), bold: true })],
                        });
                    }
                    if (line.style === "bullet") {
                        return new Paragraph({
                            bullet: { level: 0 },
                            text: line.text,
                        });
                    }
                    return new Paragraph({
                        children: [new TextRun({ text: line.text, bold: line.style === "entry" })],
                    });
                });
                const doc = new Document({ sections: [{ children: paragraphs }] });
                const blob = await Packer.toBlob(doc);
                downloadFile(blob, `${name}.docx`);
            } else if (direct) {
                const blob = await buildResumePdf(resume);
                if (action === "preview") setPdf({ source: resume, url: URL.createObjectURL(blob) });
                else downloadFile(blob, `${name}.pdf`);
            } else if (documentRef.current) {
                await printResume(documentRef.current, resume);
                setNotice("Choose Save as PDF in the browser print dialog.");
                return;
            }
            setNotice(action === "preview" ? "PDF preview ready." : "Download ready.");
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "Could not export the resume.");
        } finally {
            setBusy(false);
        }
    }

    const scoreColor =
        ats.score >= 80
            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
            : ats.score >= 50
            ? "bg-amber-50 text-amber-900 border-amber-200"
            : "bg-red-50 text-red-800 border-red-200";

    return (
        <div className="space-y-4">
            <style>{RESUME_PRINT}</style>
            <fieldset disabled={!loaded || busy} className="min-w-0 space-y-4">
                <DesignDrawer title="Resume templates" count={RESUME_TEMPLATES.length} previewId="resume-preview">
                    {(close) => (
                        <div className="grid grid-cols-2 gap-3">
                            {RESUME_TEMPLATES.map((item) => (
                                <TemplateCard
                                    key={item.id}
                                    active={item.id === resume.template}
                                    template={item}
                                    choose={() => {
                                        edit({ template: item.id });
                                        close();
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </DesignDrawer>

                {/* Top Utility & Sample Presets Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 mr-1">
                            <Sparkles size={13} aria-hidden="true" /> Load sample:
                        </span>
                        {Object.entries(ROLE_SAMPLES).map(([key, sample]) => (
                            <button
                                key={key}
                                type="button"
                                className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-800 hover:border-red-400"
                                onClick={() => {
                                    edit({ ...sample.build(), template: resume.template, paper: resume.paper });
                                    setNotice(`Loaded ${sample.label} sample resume.`);
                                }}
                            >
                                {sample.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                        <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${btn}`}>
                            Import JSON
                            <input
                                type="file"
                                accept=".json,application/json"
                                className="sr-only"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    event.target.value = "";
                                    if (file) void loadFile(file, "project");
                                }}
                            />
                        </label>
                        <button type="button" className={btn} onClick={() => void exportFile("project")}>
                            Save JSON
                        </button>
                        <button
                            type="button"
                            className={btn}
                            onClick={() => {
                                if (window.confirm("Start a blank resume? Save a JSON project file first if you need your current draft.")) {
                                    edit(blankResume());
                                }
                            }}
                        >
                            Reset
                        </button>
                    </div>
                </div>

                <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,1fr)]">
                    <div className="min-w-0 space-y-3">
                        <nav aria-label="Resume editor sections" className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                aria-pressed={tab === "profile"}
                                className={tab === "profile" ? primary : btn}
                                onClick={() => setTab("profile")}
                            >
                                Profile &amp; Skills
                            </button>
                            <button
                                type="button"
                                aria-pressed={tab === "sections"}
                                className={tab === "sections" ? primary : btn}
                                onClick={() => setTab("sections")}
                            >
                                Experience &amp; Sections
                            </button>
                            <button
                                type="button"
                                aria-pressed={tab === "ats"}
                                className={tab === "ats" ? primary : btn}
                                onClick={() => setTab("ats")}
                            >
                                <Target size={15} aria-hidden="true" /> ATS Score ({ats.score}%)
                            </button>
                        </nav>

                        {tab === "profile" && (
                            <>
                                <section className={panel} aria-label="Personal details">
                                    <h2 className="font-bold">Personal details</h2>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <Text label="Full name" value={resume.name} change={(name) => edit({ name })} />
                                        <Text label="Professional title" value={resume.headline} change={(headline) => edit({ headline })} />
                                        <Text label="Email" type="email" value={resume.email} change={(email) => edit({ email })} />
                                        <Text label="Phone" type="tel" value={resume.phone} change={(phone) => edit({ phone })} />
                                        <Text label="City or location" value={resume.location} change={(location) => edit({ location })} />
                                        <Text label="Portfolio or LinkedIn URL" value={resume.website} change={(website) => edit({ website })} />
                                    </div>
                                </section>
                                <section className={panel} aria-label="Summary and skills">
                                    <h2 className="font-bold">Summary and skills</h2>
                                    <Area label="Professional summary" value={resume.summary} max={2000} change={(summary) => edit({ summary })} />
                                    <Area label="Skills (comma-separated for ATS)" value={resume.skills} max={1500} change={(skills) => edit({ skills })} />
                                    <Area label="Languages" value={resume.languages} max={1000} change={(languages) => edit({ languages })} />
                                </section>
                                <section className={panel} aria-label="Paper and profile photo">
                                    <h2 className="font-bold">Paper and photo</h2>
                                    <Field label="Paper size">
                                        <select
                                            className={field}
                                            value={resume.paper}
                                            onChange={(event) => edit({ paper: event.target.value as Resume["paper"] })}
                                        >
                                            <option>A4</option>
                                            <option>Letter</option>
                                        </select>
                                    </Field>
                                    <div className="flex flex-wrap gap-2">
                                        <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${btn}`}>
                                            <ImagePlus size={16} aria-hidden="true" /> {resume.photo ? "Replace photo" : "Add photo"}
                                            <input
                                                type="file"
                                                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                                                className="sr-only"
                                                onChange={(event) => {
                                                    const file = event.target.files?.[0];
                                                    event.target.value = "";
                                                    if (file) void loadFile(file, "photo");
                                                }}
                                            />
                                        </label>
                                        {resume.photo && (
                                            <button type="button" className={btn} onClick={() => edit({ photo: "", showPhoto: false })}>
                                                Remove photo
                                            </button>
                                        )}
                                    </div>
                                    {resume.photo && (
                                        <label className="flex items-center gap-2 text-sm font-semibold">
                                            <input
                                                type="checkbox"
                                                className="accent-red-700"
                                                checked={resume.showPhoto}
                                                onChange={(event) => edit({ showPhoto: event.target.checked })}
                                            />{" "}
                                            Include photo in exports
                                        </label>
                                    )}
                                    <p className="text-xs text-gray-600">
                                        For strict ATS portals in the US/UK/Canada, leave the photo off unless requested.
                                    </p>
                                </section>
                            </>
                        )}

                        {tab === "sections" &&
                            resume.order.map((section, sectionIndex) => (
                                <details key={section} open={sectionIndex === 0} className={panel}>
                                    <summary className="cursor-pointer font-bold text-gray-900">
                                        {RESUME_SECTIONS[section]} ({resume.sections[section].length})
                                    </summary>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            className={btn}
                                            type="button"
                                            disabled={resume.sections[section].length === MAX_RESUME_ENTRIES}
                                            onClick={() =>
                                                updateSection(section, [...resume.sections[section], blankEntry(crypto.randomUUID())])
                                            }
                                        >
                                            <Plus size={15} aria-hidden="true" /> Add entry
                                        </button>
                                        <button
                                            className={btn}
                                            type="button"
                                            disabled={sectionIndex === 0}
                                            onClick={() => edit({ order: reorder(resume.order, sectionIndex, -1) })}
                                        >
                                            <ArrowUp size={15} aria-hidden="true" /> Move up
                                        </button>
                                        <button
                                            className={btn}
                                            type="button"
                                            disabled={sectionIndex === SECTION_KEYS.length - 1}
                                            onClick={() => edit({ order: reorder(resume.order, sectionIndex, 1) })}
                                        >
                                            <ArrowDown size={15} aria-hidden="true" /> Move down
                                        </button>
                                    </div>
                                    {resume.sections[section].map((entry, index) => (
                                        <div key={entry.id} className="space-y-3 rounded-lg border border-gray-200 p-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <h3 className="text-sm font-bold">Entry {index + 1}</h3>
                                                <div className="flex gap-1">
                                                    <button
                                                        className={btn}
                                                        type="button"
                                                        aria-label={`Move entry ${index + 1} up`}
                                                        disabled={index === 0}
                                                        onClick={() => updateSection(section, reorder(resume.sections[section], index, -1))}
                                                    >
                                                        <ArrowUp size={14} aria-hidden="true" />
                                                    </button>
                                                    <button
                                                        className={btn}
                                                        type="button"
                                                        aria-label={`Move entry ${index + 1} down`}
                                                        disabled={index === resume.sections[section].length - 1}
                                                        onClick={() => updateSection(section, reorder(resume.sections[section], index, 1))}
                                                    >
                                                        <ArrowDown size={14} aria-hidden="true" />
                                                    </button>
                                                    <button
                                                        className={btn}
                                                        type="button"
                                                        aria-label={`Remove entry ${index + 1}`}
                                                        onClick={() =>
                                                            updateSection(
                                                                section,
                                                                resume.sections[section].filter(({ id }) => id !== entry.id)
                                                            )
                                                        }
                                                    >
                                                        <Trash2 size={14} aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </div>
                                            <Text
                                                label={section === "experience" ? "Job title" : "Title"}
                                                value={entry.title}
                                                change={(title) => patchEntry(section, entry.id, { title })}
                                            />
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <Text
                                                    label={section === "education" ? "School or university" : "Organization"}
                                                    value={entry.organization}
                                                    change={(organization) => patchEntry(section, entry.id, { organization })}
                                                />
                                                <Text
                                                    label="Dates"
                                                    value={entry.dates}
                                                    change={(dates) => patchEntry(section, entry.id, { dates })}
                                                />
                                            </div>
                                            <div className="space-y-1.5">
                                                <Area
                                                    label="Highlights (one bullet per line)"
                                                    max={2500}
                                                    value={entry.details}
                                                    change={(details) => patchEntry(section, entry.id, { details })}
                                                />
                                                <div className="flex flex-wrap items-center gap-1">
                                                    <span className="text-[11px] font-semibold text-gray-500 mr-1">Insert action verb:</span>
                                                    {ACTION_VERBS.map((verb) => (
                                                        <button
                                                            key={verb}
                                                            type="button"
                                                            onClick={() => {
                                                                const sep = entry.details.trim() ? "\n" : "";
                                                                patchEntry(section, entry.id, {
                                                                    details: `${entry.details.trimEnd()}${sep}${verb} `,
                                                                });
                                                            }}
                                                            className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[11px] font-semibold text-gray-700 hover:border-red-400 hover:bg-red-50"
                                                        >
                                                            +{verb}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </details>
                            ))}

                        {tab === "ats" && (
                            <div className="space-y-4">
                                <section className={panel} aria-label="ATS readiness score">
                                    <div className="flex items-center justify-between gap-2">
                                        <h2 className="font-bold text-gray-900">ATS Readiness Score</h2>
                                        <span className={`rounded-full border px-3 py-0.5 text-sm font-extrabold ${scoreColor}`}>
                                            {ats.score} / 100
                                        </span>
                                    </div>
                                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
                                        <div
                                            className={`h-full transition-all ${
                                                ats.score >= 80 ? "bg-emerald-600" : ats.score >= 50 ? "bg-amber-500" : "bg-red-600"
                                            }`}
                                            style={{ width: `${ats.score}%` }}
                                        />
                                    </div>
                                    <ul className="space-y-2 pt-1 text-sm">
                                        {ats.checks.map((item) => (
                                            <li key={item.label} className="flex items-start gap-2">
                                                {item.ok ? (
                                                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
                                                ) : (
                                                    <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
                                                )}
                                                <div>
                                                    <p className="font-semibold text-gray-900">{item.label}</p>
                                                    {!item.ok && <p className="text-xs text-gray-600">{item.tip}</p>}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </section>

                                <section className={panel} aria-label="Job description keyword matcher">
                                    <h2 className="font-bold text-gray-900">Job Description Keyword Matcher</h2>
                                    <p className="text-xs text-gray-600">
                                        Paste a target job description below to see which important keywords are already in your
                                        resume and which ones you are missing.
                                    </p>
                                    <textarea
                                        rows={5}
                                        className={field}
                                        value={jobDesc}
                                        onChange={(e) => setJobDesc(e.target.value)}
                                        placeholder="Paste job requirements or qualifications here..."
                                    />
                                    {keywordMatch && (
                                        <div className="space-y-3 pt-1">
                                            <p className="text-sm font-bold text-gray-900">
                                                Keyword Match: <span className="text-red-700">{keywordMatch.pct}%</span>{" "}
                                                ({keywordMatch.matched.length} of {keywordMatch.matched.length + keywordMatch.missing.length})
                                            </p>
                                            {keywordMatch.matched.length > 0 && (
                                                <div>
                                                    <p className="text-xs font-bold text-emerald-800 mb-1">Matched in your resume:</p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {keywordMatch.matched.map((kw) => (
                                                            <span
                                                                key={kw}
                                                                className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                                                            >
                                                                ✓ {kw}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {keywordMatch.missing.length > 0 && (
                                                <div>
                                                    <p className="text-xs font-bold text-amber-900 mb-1">Missing (consider adding if relevant):</p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {keywordMatch.missing.map((kw) => (
                                                            <span
                                                                key={kw}
                                                                className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900"
                                                            >
                                                                + {kw}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </section>
                            </div>
                        )}
                    </div>

                    {/* Right Sticky Preview & Export Pane */}
                    <section
                        className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto"
                        aria-labelledby="resume-preview"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 id="resume-preview" tabIndex={-1} className="scroll-mt-24 font-bold text-gray-900">
                                Live Resume Preview
                            </h2>
                            <div className="flex items-center gap-1.5">
                                <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${scoreColor}`}>
                                    ATS {ats.score}%
                                </span>
                                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                    {template.name}
                                </span>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" className={primary} disabled={!lines.length} onClick={() => void exportFile("pdf")}>
                                <Download size={16} aria-hidden="true" /> {direct ? "PDF" : "Save PDF"}
                            </button>
                            <button type="button" className={btn} disabled={!lines.length} onClick={() => void exportFile("docx")}>
                                <FileText size={15} aria-hidden="true" /> Word (.docx)
                            </button>
                            {direct && (
                                <button
                                    type="button"
                                    className={btn}
                                    disabled={!lines.length}
                                    onClick={() => (showPdf ? setPdf(undefined) : void exportFile("preview"))}
                                >
                                    {showPdf ? "Live view" : "Preview PDF"}
                                </button>
                            )}
                            <button type="button" className={btn} disabled={!lines.length} onClick={() => void exportFile("text")}>
                                TXT
                            </button>
                            <button type="button" className={btn} disabled={!lines.length} onClick={() => void exportFile("copy")}>
                                <Copy size={14} aria-hidden="true" /> Copy
                            </button>
                        </div>
                        {!direct && (
                            <p className="text-xs text-gray-600">
                                Save PDF uses your browser’s print dialog to preserve non-Latin characters in your resume.
                            </p>
                        )}
                        {showPdf && (
                            <iframe
                                title="Exported resume PDF"
                                src={pdf.url}
                                className="h-[65vh] w-full rounded-lg border border-gray-200 bg-white"
                            />
                        )}
                        {!lines.length && (
                            <p className="text-xs text-slate-600">
                                Sample preview shown. Add your details or click a role sample above to start immediately.
                            </p>
                        )}
                        <div
                            hidden={showPdf}
                            className="mx-auto w-full rounded-sm border border-slate-200 bg-white p-5 shadow-md sm:p-9"
                            style={{ aspectRatio: resume.paper === "Letter" ? "612 / 792" : "595 / 842" }}
                        >
                            {lines.length ? (
                                <ResumeDocument
                                    template={template}
                                    lines={lines}
                                    previewRef={documentRef}
                                    photo={resume.showPhoto ? resume.photo : undefined}
                                />
                            ) : (
                                <ResumeDocument template={template} lines={sampleLines} />
                            )}
                        </div>
                    </section>
                </div>
            </fieldset>
            <p role="status" className="text-sm text-gray-700">
                {busy ? "Preparing your file…" : notice || storage || "Opening local draft…"}
            </p>
        </div>
    );
}
