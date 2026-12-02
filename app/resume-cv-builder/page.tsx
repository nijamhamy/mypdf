import Link from "next/link";
import { FileText } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import { TOOLS } from "@/lib/tools";
import ResumeBuilder from "./ResumeBuilder";

const id = "resume-cv-builder";
const faqs = TOOLS.find((tool) => tool.id === id)?.faqs ?? [];
export const metadata = toolMetadata(id);

export default function ResumeBuilderPage() {
    return <main className="min-h-screen bg-gray-50 px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }} />
        <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl text-sm text-gray-700">
            <ol className="flex items-center gap-2">
                <li><Link href="/" className="font-medium text-red-800 hover:underline">Home</Link></li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="font-semibold text-gray-900">Resume &amp; CV Builder</li>
            </ol>
        </nav>
        <div className="mx-auto mt-10 max-w-7xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
            <header className="mb-8 text-center">
                <div className="mb-4 inline-flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-700"><FileText className="size-8" aria-hidden="true" /></div>
                <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">ATS-Friendly Resume &amp; CV Builder</h1>
                <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
                    Choose one of 50 single-column designs. Add your experience, education and skills, check the preview, and export a resume with selectable text.
                </p>
            </header>
            <ResumeBuilder />
        </div>
        <article className="mx-auto mt-6 max-w-7xl space-y-7 rounded-2xl border border-gray-100 bg-white p-5 text-gray-800 shadow-sm sm:p-8">
            <section>
                <h2 className="text-2xl font-bold text-gray-900">How to build a resume for an online application</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
                    <li>Open Template Setup and choose a design. Enter the name, job title and contact details you want recruiters to see.</li>
                    <li>Add work experience, education, projects and certifications. Put each achievement or responsibility on a separate line.</li>
                    <li>Review the preview and export the PDF. Copy a few lines from the downloaded PDF into a text editor to check that the text and section order come through.</li>
                    <li>Save the editable project if you want to tailor the resume for a different role.</li>
                </ol>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">Example for a career change</h2>
                <p className="mt-3 leading-relaxed">If you are moving from retail into operations, describe the work you actually did in terms relevant to the role. A line such as “Coordinated stock counts across three departments and reconciled weekly inventory records” gives the recruiter more detail than “Responsible for inventory.” Move a relevant project or certification above education if it helps explain the transition.</p>
            </section>
            <section>
                <h2 className="text-2xl font-bold text-gray-900">Resume builder questions</h2>
                <div className="mt-4 space-y-3">{faqs.map(({ q, a }) => <details key={q} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 leading-relaxed">{a}</p>
                </details>)}</div>
            </section>
            <nav aria-label="Related tools" className="flex flex-wrap gap-4 border-t border-gray-200 pt-4 font-semibold text-red-800">
                <Link className="underline" href="/certificate-maker">Create a certificate</Link>
                <Link className="underline" href="/merge-pdf">Combine supporting documents</Link>
            </nav>
        </article>
    </main>;
}
