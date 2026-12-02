const looks = [
    ["Classic", "serif", "rule", 1, "center", 27],
    ["Modern", "sans", "short", 1, "accent", 30],
    ["Compact", "sans", "rule", .91, "plain", 23],
    ["Executive", "serif", "band", 1.04, "accent", 30],
    ["Plain", "sans", "plain", 1, "plain", 25],
    ["Editorial", "serif", "short", 1.08, "plain", 31],
    ["Technical", "mono", "rule", .94, "accent", 25],
    ["Professional", "sans", "band", 1, "plain", 28],
    ["Academic", "serif", "double", .94, "center", 26],
    ["Open", "sans", "double", 1.1, "center", 29],
] as const;

const colors = [["Ink", "#252c36"], ["Navy", "#1d3f64"], ["Forest", "#295344"], ["Slate", "#414e5e"], ["Burgundy", "#752d48"]] as const;

export const RESUME_TEMPLATES = colors.flatMap(([color, accent], offset) =>
    looks.map(([label, font, divider, spacing, header, nameSize], index) => {
        const [palette, ink] = colors[(offset + index) % colors.length] ?? [color, accent];
        return { id: `${label.toLowerCase()}-${palette.toLowerCase()}`, name: `${label} ${palette}`, font, divider, spacing, accent: ink, header, nameSize };
    }));

export const RESUME_SECTIONS = { experience: "Work Experience", education: "Education", projects: "Projects", certifications: "Certifications" } as const;
export type ResumeSection = keyof typeof RESUME_SECTIONS;
export const SECTION_KEYS = Object.keys(RESUME_SECTIONS) as ResumeSection[];
export const MAX_RESUME_ENTRIES = 20;
export type ResumeEntry = { id: string; title: string; organization: string; dates: string; details: string };
export type Resume = {
    version: 1; template: string; paper: "A4" | "Letter";
    name: string; headline: string; email: string; phone: string; location: string; website: string;
    summary: string; skills: string; languages: string;
    photo: string; showPhoto: boolean; sections: Record<ResumeSection, ResumeEntry[]>; order: ResumeSection[];
};

export function blankEntry(id: string): ResumeEntry {
    return { id, title: "", organization: "", dates: "", details: "" };
}

export function blankResume(): Resume {
    return {
        version: 1, template: RESUME_TEMPLATES[0].id, paper: "A4",
        name: "", headline: "", email: "", phone: "", location: "", website: "",
        summary: "", skills: "", languages: "", photo: "", showPhoto: false,
        sections: { experience: [blankEntry("experience-1")], education: [blankEntry("education-1")], projects: [], certifications: [] },
        order: [...SECTION_KEYS],
    };
}

export function templateFor(resume: Resume) {
    return RESUME_TEMPLATES.find(({ id }) => id === resume.template) ?? RESUME_TEMPLATES[0];
}

export type ResumeLine = { style: "name" | "headline" | "contact" | "section" | "entry" | "meta" | "body" | "bullet"; text: string };

export function resumeLines(resume: Resume): ResumeLine[] {
    const lines: ResumeLine[] = [];
    const push = (style: ResumeLine["style"], text: string) => {
        if (text.trim()) lines.push({ style, text: text.trim() });
    };
    const plain = (heading: string, body: string) => {
        if (!body.trim()) return;
        push("section", heading);
        body.split(/\r?\n/).forEach((line) => push("body", line));
    };
    push("name", resume.name);
    push("headline", resume.headline);
    push("contact", [resume.email, resume.phone, resume.location, resume.website].map((value) => value.trim()).filter(Boolean).join(" | "));
    plain("Professional Summary", resume.summary);
    plain("Skills", resume.skills);
    for (const section of resume.order) {
        const entries = resume.sections[section].filter(({ title, organization, dates, details }) => [title, organization, dates, details].some((value) => value.trim()));
        if (!entries.length) continue;
        push("section", RESUME_SECTIONS[section]);
        for (const { title, organization, dates, details } of entries) {
            push("entry", title);
            push("meta", [organization, dates].map((value) => value.trim()).filter(Boolean).join(" | "));
            details.split(/\r?\n/).forEach((line) => push("bullet", line.replace(/^\s*[-*•]\s+/, "")));
        }
    }
    plain("Languages", resume.languages);
    return lines;
}

export function resumeText(resume: Resume) {
    return resumeLines(resume).map(({ style, text }, index) =>
        `${style === "section" && index > 0 ? "\n" : ""}${style === "bullet" ? "- " : ""}${text}`).join("\n") + "\n";
}

export function parseResume(value: unknown): Resume {
    const object = (entry: unknown) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error("Invalid resume project.");
        return entry as Record<string, unknown>;
    };
    const str = (entry: unknown, max = 180) => {
        if (typeof entry !== "string" || entry.length > max) throw new Error("Invalid resume field.");
        return entry;
    };
    const r = object(value);
    if (r.version !== 1 || !RESUME_TEMPLATES.some(({ id }) => id === r.template) || (r.paper !== "A4" && r.paper !== "Letter")) throw new Error("Unsupported resume project.");
    const rawSections = object(r.sections);
    const sections = Object.fromEntries(SECTION_KEYS.map((section) => {
        const rows = rawSections[section];
        if (!Array.isArray(rows) || rows.length > MAX_RESUME_ENTRIES) throw new Error("Invalid resume section.");
        const ids = new Set<string>();
        return [section, rows.map((row) => {
            const entry = object(row);
            const id = str(entry.id, 80);
            if (!id || ids.has(id)) throw new Error("Invalid resume entry ID.");
            ids.add(id);
            return { id, title: str(entry.title), organization: str(entry.organization), dates: str(entry.dates), details: str(entry.details, 2500) };
        })];
    })) as Resume["sections"];
    if (!Array.isArray(r.order) || r.order.length !== SECTION_KEYS.length || SECTION_KEYS.some((key) => !r.order || !(r.order as unknown[]).includes(key))) {
        throw new Error("Invalid resume section order.");
    }
    const photo = str(r.photo, 6_000_000);
    if (photo && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)) throw new Error("Invalid resume photo.");
    return {
        version: 1, template: str(r.template), paper: r.paper, name: str(r.name), headline: str(r.headline),
        email: str(r.email), phone: str(r.phone), location: str(r.location), website: str(r.website),
        summary: str(r.summary, 2000), skills: str(r.skills, 1500), languages: str(r.languages, 1000),
        photo, showPhoto: r.showPhoto === true, sections, order: r.order as ResumeSection[],
    };
}
