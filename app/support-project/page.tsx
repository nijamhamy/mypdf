import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Support the MyPDF project",
    description: "Help improve the MyPDF browser tools by reporting a problem, suggesting a feature or sharing a tool.",
    alternates: { canonical: "/support-project" },
};

export default function SupportProjectPage() {
    return (
        <main className="bg-gray-50 px-4 py-12 sm:px-6">
            <article className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 sm:p-10">
                <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">Support the MyPDF project</h1>
                <p className="mt-4 leading-relaxed text-gray-700">
                    If a tool saved you time, share its link with someone doing the same job. If you got stuck, tell us where the process broke down so we can improve it.
                </p>

                <h2 className="mt-8 text-xl font-bold text-gray-900">Report a problem or suggest a feature</h2>
                <p className="mt-3 leading-relaxed text-gray-700">
                    Include the tool name, your browser and device, and the steps that led to the problem. If the tool produced a file, describe the result you expected and what you saw. Leave private document details out of your report.
                </p>
                <Link href="/feedback" className="mt-3 inline-block font-semibold text-red-800 underline">Send feedback</Link>

                <h2 className="mt-8 text-xl font-bold text-gray-900">Share a tool that helped</h2>
                <p className="mt-3 leading-relaxed text-gray-700">
                    Open the tool you used and copy its page address. Sending that link takes the recipient straight to the tool and its guide.
                </p>
                <Link href="/pdf-converter" className="mt-3 inline-block font-semibold text-red-800 underline">Browse PDF and image tools</Link>
            </article>
        </main>
    );
}
