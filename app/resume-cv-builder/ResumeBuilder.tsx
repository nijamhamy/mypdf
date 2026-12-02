"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { ArrowDown, ArrowUp, Check, Download, ImagePlus, Plus, Trash2 } from "lucide-react";
import DesignDrawer from "@/components/DesignDrawer";
import { downloadFile, fileStem, localDraft, readCertificateImage } from "@/lib/certificate-browser";
import {
    blankEntry, blankResume, MAX_RESUME_ENTRIES, parseResume, resumeLines, resumeText, RESUME_SECTIONS,
    RESUME_TEMPLATES, SECTION_KEYS, templateFor, type Resume, type ResumeEntry, type ResumeLine, type ResumeSection,
} from "@/lib/resume";
import { buildResumePdf, printableInStandardFonts, printResume, RESUME_PRINT } from "@/lib/resume-pdf";

const btn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 hover:border-red-600 disabled:opacity-40";
const primary = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40";
const field = "mt-1 block w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900";
const panel = "space-y-3 rounded-xl border border-gray-200 bg-white p-4";
const draftKey = "resume-cv-builder";
const blankSample = blankResume();
const sampleLines = resumeLines({
    ...blankSample,
    name: "Alex Morgan",
    headline: "Senior Product Designer",
    email: "alex@example.com",
    location: "Austin, TX",
    summary: "Product designer with six years of experience creating accessible digital services.",
    skills: "User research, prototyping, design systems",
    sections: {
        ...blankSample.sections,
        experience: [
            { ...blankEntry("sample-job"), title: "Product Designer", organization: "Northline Studio", dates: "2021 – Present",
                details: "Led onboarding research and redesigned the signup flow.\nBuilt a shared component library for three product teams." },
        ],
        education: [{ ...blankEntry("sample-education"), title: "B.A. in Design", organization: "Hawthorn University", dates: "2018" }],
    },
});

function Field({ label, children }: { label: string; children: ReactNode }) {
    return <label className="block min-w-0 text-sm font-semibold text-gray-800">{label}{children}</label>;
}

function Text({ label, value, change, type = "text" }: { label: string; value: string; change: (value: string) => void; type?: string }) {
    return <Field label={label}><input className={field} type={type} maxLength={180} dir="auto" value={value} onChange={(event) => change(event.target.value)} /></Field>;
}

function Area({ label, value, change, max }: { label: string; value: string; change: (value: string) => void; max: number }) {
    return <Field label={label}><textarea className={field} rows={4} maxLength={max} dir="auto" value={value} onChange={(event) => change(event.target.value)} /></Field>;
}

function ResumeDocument({ template, lines, photo, previewRef, miniature = false }: {
    template: typeof RESUME_TEMPLATES[number]; lines: ResumeLine[]; photo?: string;
    previewRef?: Ref<HTMLDivElement>; miniature?: boolean;
}) {
    return <div ref={previewRef} className={`resume-document ${miniature ? "resume-mini" : ""}`}
        data-font={template.font} data-divider={template.divider} data-header={template.header} data-photo={photo ? true : undefined}
        style={{ "--accent": template.accent, "--spacing": template.spacing, "--name-size": template.nameSize } as CSSProperties}>
        {photo && (
            // User-provided data URLs stay in the local editor.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="resume-photo" src={photo} alt="" />
        )}
        {lines.map(({ style, text }, index) => {
            const label = <bdi>{text}</bdi>;
            if (style === "section") return <h3 className="resume-section" key={index}>{label}</h3>;
            return <p className={`resume-${style}`} key={index}>{style === "bullet" && "- "}{label}</p>;
        })}
    </div>;
}

function TemplateCard({ template, active, choose }: { template: typeof RESUME_TEMPLATES[number]; active: boolean; choose: () => void }) {
    return <button type="button" aria-pressed={active} className={`min-w-0 overflow-hidden rounded-xl border bg-white text-left hover:border-red-500 ${active ? "border-red-700 ring-1 ring-red-700" : "border-gray-200"}`} onClick={choose}>
        <div className="bg-slate-100 p-2.5" aria-hidden="true">
            <div className="mx-auto aspect-[595/842] max-w-40 overflow-hidden rounded-sm border border-slate-200 bg-white p-3 shadow-sm">
                <ResumeDocument template={template} lines={sampleLines} miniature />
            </div>
        </div>
        <span className="flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-gray-800">{template.name}{active && <Check size={15} className="shrink-0 text-red-700" aria-hidden="true" />}</span>
    </button>;
}

export default function ResumeBuilder() {
    const [resume, setResume] = useState(blankResume);
    const [loaded, setLoaded] = useState(false);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [storage, setStorage] = useState("");
    const [tab, setTab] = useState<"profile" | "sections">("profile");
    const [pdf, setPdf] = useState<{ url: string; source: Resume }>();
    const documentRef = useRef<HTMLDivElement>(null);
    const template = templateFor(resume);
    const lines = resumeLines(resume);
    const direct = printableInStandardFonts(resume);
    const showPdf = pdf?.source === resume;

    useEffect(() => {
        let active = true;
        localDraft(undefined, draftKey).then((value) => { if (active && value) setResume(parseResume(value)); })
            .catch(() => { if (active) setStorage("Local draft could not be opened."); })
            .finally(() => { if (active) setLoaded(true); });
        return () => { active = false; };
    }, []);
    useEffect(() => {
        if (!loaded) return;
        let active = true;
        localDraft(resume, draftKey).then(() => { if (active) setStorage("Draft saved on this device."); })
            .catch(() => { if (active) setStorage("Draft storage is unavailable. Download a project file to keep your edits."); });
        return () => { active = false; };
    }, [loaded, resume]);
    useEffect(() => () => { if (pdf) URL.revokeObjectURL(pdf.url); }, [pdf]);

    function edit(patch: Partial<Resume>) {
        setPdf(undefined);
        setResume((value) => ({ ...value, ...patch }));
        setNotice("");
    }

    function updateSection(section: ResumeSection, entries: ResumeEntry[]) {
        edit({ sections: { ...resume.sections, [section]: entries } });
    }

    function patchEntry(section: ResumeSection, id: string, patch: Partial<ResumeEntry>) {
        updateSection(section, resume.sections[section].map((entry) => entry.id === id ? { ...entry, ...patch } : entry));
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
                setNotice("Photo added. Enable it in the resume when you need a version with a photo.");
            } else {
                if (file.size > 7_000_000) throw new Error("Choose a resume project under 7 MB.");
                edit(parseResume(JSON.parse(await file.text())));
                setNotice("Resume project opened.");
            }
        } catch (error) { setNotice(error instanceof Error ? error.message : "Could not open that file."); }
        finally { setBusy(false); }
    }

    async function exportFile(action: "pdf" | "preview" | "text" | "project") {
        setBusy(true);
        setNotice("");
        const name = fileStem(resume.name || "resume");
        try {
            if (action === "project") downloadFile(new Blob([JSON.stringify(resume)], { type: "application/json" }), `${name}.resume.json`);
            else if (action === "text") downloadFile(new Blob([resumeText(resume)], { type: "text/plain;charset=utf-8" }), `${name}.txt`);
            else if (direct) {
                const blob = await buildResumePdf(resume);
                if (action === "preview") setPdf({ source: resume, url: URL.createObjectURL(blob) });
                else downloadFile(blob, `${name}.pdf`);
            } else if (documentRef.current) {
                await printResume(documentRef.current, resume);
                setNotice("Choose Save as PDF in the browser print dialog.");
                return;
            }
            setNotice(action === "preview" ? "PDF preview ready." : "Download ready.");
        } catch (error) { setNotice(error instanceof Error ? error.message : "Could not export the resume."); }
        finally { setBusy(false); }
    }

    return <div className="space-y-4">
        <style>{RESUME_PRINT}</style>
        <fieldset disabled={!loaded || busy} className="min-w-0 space-y-4">
            <DesignDrawer title="Resume templates" count={RESUME_TEMPLATES.length} previewId="resume-preview">{(close) =>
                <div className="grid grid-cols-2 gap-3">{RESUME_TEMPLATES.map((item) =>
                    <TemplateCard key={item.id} active={item.id === resume.template} template={item} choose={() => { edit({ template: item.id }); close(); }} />)}</div>
            }</DesignDrawer>
            <div className="flex flex-wrap gap-2">
                <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${btn}`}>Import project
                    <input type="file" accept=".json,application/json" className="sr-only" onChange={(event) => {
                        const file = event.target.files?.[0]; event.target.value = ""; if (file) void loadFile(file, "project");
                    }} />
                </label>
                <button type="button" className={btn} onClick={() => void exportFile("project")}>Save project</button>
                <button type="button" className={btn} onClick={() => { if (window.confirm("Start a new resume? Save a project file first if you need the current draft.")) edit(blankResume()); }}>New resume</button>
            </div>
            <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,1fr)]">
                <div className="min-w-0 space-y-3">
                    <nav aria-label="Resume editor sections" className="flex flex-wrap gap-2">
                        <button type="button" aria-pressed={tab === "profile"} className={tab === "profile" ? primary : btn} onClick={() => setTab("profile")}>Profile and skills</button>
                        <button type="button" aria-pressed={tab === "sections"} className={tab === "sections" ? primary : btn} onClick={() => setTab("sections")}>Resume sections</button>
                    </nav>
                    {tab === "profile" ? <>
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
                            <Area label="Skills" value={resume.skills} max={1500} change={(skills) => edit({ skills })} />
                            <Area label="Languages" value={resume.languages} max={1000} change={(languages) => edit({ languages })} />
                        </section>
                        <section className={panel} aria-label="Paper and profile photo">
                            <h2 className="font-bold">Paper and photo</h2>
                            <Field label="Paper size"><select className={field} value={resume.paper} onChange={(event) => edit({ paper: event.target.value as Resume["paper"] })}><option>A4</option><option>Letter</option></select></Field>
                            <div className="flex flex-wrap gap-2">
                                <label className={`cursor-pointer focus-within:ring-2 focus-within:ring-red-700 ${btn}`}><ImagePlus size={16} aria-hidden="true" /> {resume.photo ? "Replace photo" : "Add photo"}
                                    <input type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => {
                                        const file = event.target.files?.[0]; event.target.value = ""; if (file) void loadFile(file, "photo");
                                    }} />
                                </label>
                                {resume.photo && <button type="button" className={btn} onClick={() => edit({ photo: "", showPhoto: false })}>Remove photo</button>}
                            </div>
                            {resume.photo && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={resume.showPhoto} onChange={(event) => edit({ showPhoto: event.target.checked })} /> Include photo in exports</label>}
                            <p className="text-sm text-gray-600">For ATS submissions, leave the photo off unless the employer asks for one.</p>
                        </section>
                    </> : resume.order.map((section, sectionIndex) => (
                        <details key={section} open={sectionIndex === 0} className={panel}>
                            <summary className="cursor-pointer font-bold text-gray-900">{RESUME_SECTIONS[section]} ({resume.sections[section].length})</summary>
                            <div className="flex flex-wrap gap-2">
                                <button className={btn} type="button" disabled={resume.sections[section].length === MAX_RESUME_ENTRIES} onClick={() => updateSection(section, [...resume.sections[section], blankEntry(crypto.randomUUID())])}><Plus size={16} aria-hidden="true" /> Add entry</button>
                                <button className={btn} type="button" disabled={sectionIndex === 0} onClick={() => edit({ order: reorder(resume.order, sectionIndex, -1) })}><ArrowUp size={16} aria-hidden="true" /> Move section up</button>
                                <button className={btn} type="button" disabled={sectionIndex === SECTION_KEYS.length - 1} onClick={() => edit({ order: reorder(resume.order, sectionIndex, 1) })}><ArrowDown size={16} aria-hidden="true" /> Move section down</button>
                            </div>
                            {resume.sections[section].map((entry, index) => <div key={entry.id} className="space-y-3 rounded-lg border border-gray-200 p-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-sm font-bold">Entry {index + 1}</h3>
                                    <div className="flex gap-1">
                                        <button className={btn} type="button" aria-label={`Move entry ${index + 1} up`} disabled={index === 0} onClick={() => updateSection(section, reorder(resume.sections[section], index, -1))}><ArrowUp size={15} aria-hidden="true" /></button>
                                        <button className={btn} type="button" aria-label={`Move entry ${index + 1} down`} disabled={index === resume.sections[section].length - 1} onClick={() => updateSection(section, reorder(resume.sections[section], index, 1))}><ArrowDown size={15} aria-hidden="true" /></button>
                                        <button className={btn} type="button" aria-label={`Remove entry ${index + 1}`} onClick={() => updateSection(section, resume.sections[section].filter(({ id }) => id !== entry.id))}><Trash2 size={15} aria-hidden="true" /></button>
                                    </div>
                                </div>
                                <Text label={section === "experience" ? "Job title" : "Title"} value={entry.title} change={(title) => patchEntry(section, entry.id, { title })} />
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <Text label={section === "education" ? "School or university" : "Organization"} value={entry.organization} change={(organization) => patchEntry(section, entry.id, { organization })} />
                                    <Text label="Dates" value={entry.dates} change={(dates) => patchEntry(section, entry.id, { dates })} />
                                </div>
                                <Area label="Highlights (one per line)" max={2500} value={entry.details} change={(details) => patchEntry(section, entry.id, { details })} />
                            </div>)}
                        </details>
                    ))}
                </div>
                <section className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto" aria-labelledby="resume-preview">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 id="resume-preview" tabIndex={-1} className="scroll-mt-24 font-bold text-gray-900">Resume preview</h2>
                        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">{template.name}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" className={primary} disabled={!lines.length} onClick={() => void exportFile("pdf")}><Download size={16} aria-hidden="true" /> {direct ? "Download PDF" : "Save as PDF"}</button>
                        {direct && <button type="button" className={btn} disabled={!lines.length} onClick={() => showPdf ? setPdf(undefined) : void exportFile("preview")}>{showPdf ? "Live design" : "Preview PDF"}</button>}
                        <button type="button" className={btn} disabled={!lines.length} onClick={() => void exportFile("text")}>Download TXT</button>
                    </div>
                    {!direct && <p className="text-sm text-gray-600">Save as PDF uses your browser’s print dialog to preserve the characters in your resume.</p>}
                    {showPdf && <iframe title="Exported resume PDF" src={pdf.url} className="h-[65vh] w-full rounded-lg border border-gray-200 bg-white" />}
                    {!lines.length && <p className="text-sm text-slate-600">Sample preview. Add your details to replace the sample.</p>}
                    <div hidden={showPdf} className="mx-auto w-full rounded-sm border border-slate-200 bg-white p-5 shadow-md sm:p-9"
                        style={{ aspectRatio: resume.paper === "Letter" ? "612 / 792" : "595 / 842" }}>
                        {lines.length ? <ResumeDocument template={template} lines={lines} previewRef={documentRef} photo={resume.showPhoto ? resume.photo : undefined} />
                            : <ResumeDocument template={template} lines={sampleLines} />}
                    </div>
                </section>
            </div>
        </fieldset>
        <p role="status" className="text-sm text-gray-700">{busy ? "Preparing your file…" : notice || storage || "Opening local draft…"}</p>
    </div>;
}
