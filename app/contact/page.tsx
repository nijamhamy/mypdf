import { SITE as siteConfig } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import ContactClient from "./ContactClient";

const URL_ = `${siteConfig.url}/contact`;
const TITLE = "Contact Us — Support, Feedback & Inquiries | MyPDF.site";
const DESCRIPTION =
    "Contact MyPDF.site for support, bug reports, feature suggestions, or privacy inquiries. Reach our team directly at mypdfayan@gmail.com.";

export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: URL_ },
    openGraph: {
        title: TITLE,
        description: DESCRIPTION,
        url: URL_,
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

const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "ContactPage",
            "@id": `${URL_}#page`,
            name: "Contact MyPDF.site",
            url: URL_,
            description: DESCRIPTION,
            mainEntity: {
                "@type": "Organization",
                name: "MyPDF.site",
                url: `${siteConfig.url}/`,
                email: "mypdfayan@gmail.com",
            },
        },
        {
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${siteConfig.url}/` },
                { "@type": "ListItem", position: 2, name: "Contact", item: URL_ },
            ],
        },
    ],
};

export default function ContactPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
            />

            <ContactClient
                bottomContent={
                    <section className="rounded-3xl border border-gray-200 bg-white p-8 sm:p-10 shadow-sm space-y-6 text-gray-800 leading-relaxed">
                        <h2 className="text-2xl font-bold text-gray-900">How We Can Help</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                            <div className="rounded-2xl bg-gray-50 p-5 border border-gray-200">
                                <h3 className="font-bold text-gray-900 mb-1">Technical &amp; Tool Issues</h3>
                                <p className="text-gray-700">
                                    If a PDF fails to render, merge, or convert, tell us which tool you used, your browser (Chrome, Edge, Safari, Firefox), and the approximate file size.
                                </p>
                            </div>
                            <div className="rounded-2xl bg-gray-50 p-5 border border-gray-200">
                                <h3 className="font-bold text-gray-900 mb-1">New Tool Requests</h3>
                                <p className="text-gray-700">
                                    Need a specific PDF or image workflow added to MyPDF.site? Share your use case and we will consider it for upcoming updates.
                                </p>
                            </div>
                            <div className="rounded-2xl bg-gray-50 p-5 border border-gray-200">
                                <h3 className="font-bold text-gray-900 mb-1">Privacy &amp; Policy Questions</h3>
                                <p className="text-gray-700">
                                    Learn how client-side processing keeps files on your device on our{" "}
                                    <Link href="/privacy" className="text-blue-700 underline">Privacy Policy</Link>,{" "}
                                    <Link href="/about" className="text-blue-700 underline">About</Link>, and{" "}
                                    <Link href="/faq" className="text-blue-700 underline">FAQ</Link> pages.
                                </p>
                            </div>
                        </div>
                    </section>
                }
            >
                <nav aria-label="Breadcrumb" className="text-sm text-gray-700">
                    <ol className="flex flex-wrap items-center gap-2">
                        <li><Link href="/" className="text-blue-700 hover:underline">Home</Link></li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-medium text-gray-900">Contact</li>
                    </ol>
                </nav>
            </ContactClient>
        </>
    );
}