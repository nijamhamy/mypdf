import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { Bug, Clock, Lightbulb, MessageSquare } from "lucide-react";
import FeedbackForm from "./FeedbackForm";


const SITE = siteConfig.url;
const SLUG = "feedback";
const PAGE_URL = `${SITE}/${SLUG}`;
// 58 characters including " | MyPDF.site"
const TITLE = "Send Feedback, Report a Bug or Suggest a Tool | MyPDF.site";
// 147 characters
const DESCRIPTION =
    "Report a bug, request a feature or share feedback about the MyPDF.site PDF tools. Pick a tool, rate your experience and optionally ask for a reply.";


export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    openGraph: {
        title: TITLE,
        description: DESCRIPTION,
        url: PAGE_URL,
        siteName: "mypdf.site",
        type: "website",
        locale: "en_US",
        images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "mypdf.site" }],
    },
    twitter: {
        card: "summary_large_image",
        title: TITLE,
        description: DESCRIPTION,
        images: ["/og-image.png"],
    },
};


const TIPS = [
    {
        icon: Bug,
        title: "Found a bug?",
        text: "Tell us which tool you used, what you expected, what happened, and your browser and device. Do not include confidential document contents.",
    },
    {
        icon: Lightbulb,
        title: "Have an idea?",
        text: "Describe the task you are trying to finish, and we can consider how the tools might support it.",
    },
    {
        icon: Clock,
        title: "Need a reply?",
        text: "If the form offers a reply option, select it and enter an email address you can access. We cannot promise a response time.",
    },
];


const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "ContactPage",
            "@id": `${PAGE_URL}#page`,
            name: "Send Feedback",
            url: PAGE_URL,
            description: DESCRIPTION,
            inLanguage: "en",
            breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
        },
        {
            "@type": "BreadcrumbList",
            "@id": `${PAGE_URL}#breadcrumb`,
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
                { "@type": "ListItem", position: 2, name: "Send Feedback", item: PAGE_URL },
            ],
        },
    ],
};


export default function FeedbackPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
            />
            <div className="bg-gray-50 px-4 pt-6 sm:px-6 lg:px-8">
                <nav aria-label="Breadcrumb" className="mx-auto max-w-3xl text-sm text-gray-800">
                    <ol className="flex flex-wrap items-center gap-2">
                        <li>
                            <Link href="/" className="font-medium text-blue-700 underline-offset-2 hover:underline">Home</Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Send Feedback</li>
                    </ol>
                </nav>
            </div>
            <main className="min-h-screen bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-3xl space-y-10">
                    <header className="text-center">
                        <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 shadow-sm">
                            <MessageSquare className="h-8 w-8" aria-hidden="true" />
                        </div>
                        <h1 className="mb-3 text-4xl font-extrabold tracking-tight text-gray-900">We value your feedback</h1>
                        <p className="mx-auto max-w-xl text-lg text-gray-700">
                            Report a problem, suggest a tool, or tell us what works well.
                        </p>
                    </header>


                    <section aria-labelledby="tips-heading">
                        <h2 id="tips-heading" className="sr-only">Tips for useful feedback</h2>
                        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            {TIPS.map((tip) => (
                                <li key={tip.title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                                    <tip.icon className="mb-2 h-6 w-6 text-blue-700" aria-hidden="true" />
                                    <h3 className="mb-1 text-sm font-bold text-gray-900">{tip.title}</h3>
                                    <p className="text-xs leading-relaxed text-gray-700">{tip.text}</p>
                                </li>
                            ))}
                        </ul>
                    </section>


                    <section aria-labelledby="feedback-form-heading" className="relative rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10">
                        <h2 id="feedback-form-heading" className="mb-6 text-2xl font-bold text-gray-900">Send your message</h2>
                        <FeedbackForm />
                        <p className="mt-6 text-xs leading-relaxed text-gray-700">
                            Information you submit, including an email address if you provide one, is used to review feedback and reply when requested. See the{" "}
                            <Link href="/privacy" className="text-blue-700 underline">Privacy Policy</Link> for details.
                        </p>
                    </section>


                    <p className="text-center text-sm text-gray-700">
                        Looking for quick answers? See the{" "}
                        <Link href="/faq" className="text-blue-700 underline">FAQ</Link> or the{" "}
                        <Link href="/features" className="text-blue-700 underline">guides</Link>.
                    </p>
                </div>
            </main>
        </>
    );
}