import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

const PAGE_URL = `${SITE.url}/support-project`;
const DESCRIPTION =
    "Help improve the free browser-based PDF tools on mypdf.site by reporting bugs, suggesting new workflows, or sharing tools with colleagues and students.";

export const metadata: Metadata = {
    title: "Support the MyPDF Project",
    description: DESCRIPTION,
    alternates: { canonical: "/support-project" },
    openGraph: {
        title: "Support the MyPDF Project | mypdf.site",
        description: DESCRIPTION,
        url: PAGE_URL,
        siteName: "mypdf.site",
        type: "website",
        locale: "en_US",
        images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Support mypdf.site" }],
    },
    twitter: {
        card: "summary_large_image",
        title: "Support the MyPDF Project | mypdf.site",
        description: DESCRIPTION,
        images: ["/og-image.png"],
    },
};

export default function SupportProjectPage() {
    return (
        <main className="min-h-screen bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
            <article className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10">
                <nav aria-label="Breadcrumb" className="mb-4 text-sm text-gray-700">
                    <ol className="flex items-center gap-2">
                        <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Support the project</li>
                    </ol>
                </nav>

                <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">Support the MyPDF project</h1>
                <p className="mt-4 leading-relaxed text-gray-700">
                    {SITE.name} is built and maintained independently so anyone can merge, compress, convert, sign, and scan
                    documents right in their browser without uploading private files or paying for a subscription. Every tool runs
                    locally on your device, keeping contracts, invoices, IDs, and study materials completely private.
                </p>

                <h2 className="mt-8 text-xl font-bold text-gray-900">1. Report a bug or edge case</h2>
                <p className="mt-3 leading-relaxed text-gray-700">
                    Real-world PDFs vary widely—some come from scanners, some from Word or Canva, and others contain unusual fonts
                    or page sizes. If a tool produced an unexpected output or failed to process a file, telling us what happened
                    helps us fix it for everyone.
                </p>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
                    <li>Mention the tool name (for example, Merge PDF, Compress PDF, or PDF to Word).</li>
                    <li>Include your browser and device (such as Chrome on Windows or Safari on iPhone).</li>
                    <li>Describe the steps you followed and the result you expected versus what you saw.</li>
                    <li>Never include confidential document contents, passwords, or personal ID numbers.</li>
                </ul>
                <Link href="/feedback" className="mt-4 inline-block font-semibold text-red-800 underline">
                    Send a bug report or feedback
                </Link>

                <h2 className="mt-8 text-xl font-bold text-gray-900">2. Suggest a new tool or workflow</h2>
                <p className="mt-3 leading-relaxed text-gray-700">
                    Many tools on {SITE.name}—including Black &amp; White PDF conversion for printing textbooks, passport photo
                    sheets, and browser-based OCR—were added because users asked for practical ways to handle everyday document
                    jobs. If there is a repetitive PDF or image task you wish you could finish in one tab, let us know.
                </p>
                <Link href="/contact" className="mt-3 inline-block font-semibold text-red-800 underline">
                    Contact us with your idea
                </Link>

                <h2 className="mt-8 text-xl font-bold text-gray-900">3. Share a tool that saved you time</h2>
                <p className="mt-3 leading-relaxed text-gray-700">
                    The simplest way to support an independent web project is to share it with coworkers, classmates, or friends
                    who need a quick, privacy-friendly PDF utility. Copy the direct address of the tool you used so they land
                    straight on the tool and its step-by-step guide.
                </p>
                <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
                    <Link href="/pdf-converter" className="text-red-800 underline">Browse all PDF &amp; image tools</Link>
                    <Link href="/blogs" className="text-red-800 underline">Read our PDF guides</Link>
                    <Link href="/about" className="text-red-800 underline">Learn more about {SITE.name}</Link>
                </div>
            </article>
        </main>
    );
}

