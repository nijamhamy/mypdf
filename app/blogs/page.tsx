import type { Metadata } from "next";
import Link from "next/link";
import BlogCard from "@/components/BlogCard";
import { getAllLabels, getAllPosts } from "@/lib/blog";

export const revalidate = 60; // must be a plain number (was 300)

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://mypdf.site").replace(/\/$/, "");
const DEFAULT_OG = `${SITE_URL}/og-image.png`;
const BLOGS_URL = `${SITE_URL}/blogs`;

export const metadata: Metadata = {
    title: "Blogs – PDF Tips, Guides & Updates",
    description: "Practical guides and updates on working with PDF files: merging, compressing, converting and keeping documents private.",
    alternates: { canonical: "/blogs" },
    openGraph: {
        type: "website",
        url: BLOGS_URL,
        title: "Blogs – PDF Tips, Guides & Updates",
        description: "Practical guides and updates on working with PDF files.",
        siteName: "mypdf.site",
        images: [{ url: DEFAULT_OG, width: 1200, height: 630 }],
    },
    twitter: {
        card: "summary_large_image",
        title: "Blogs – PDF Tips, Guides & Updates",
        description: "Practical guides and updates on working with PDF files.",
        images: [DEFAULT_OG],
    },
};

export default async function BlogsPage() {
    const [posts, labels] = await Promise.all([getAllPosts(), getAllLabels()]);

    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": `${BLOGS_URL}#collection`,
                name: "mypdf.site Blogs",
                url: BLOGS_URL,
                description: "Guides, tips and updates for everyday PDF work.",
                inLanguage: "en",
                isPartOf: { "@id": `${SITE_URL}/#website` },
                breadcrumb: { "@id": `${BLOGS_URL}#breadcrumb` },
                ...(posts.length > 0
                    ? {
                        mainEntity: {
                            "@type": "ItemList",
                            itemListElement: posts.slice(0, 20).map((p, i) => ({
                                "@type": "ListItem",
                                position: i + 1,
                                name: p.title,
                                url: `${SITE_URL}/blogs/${p.slug}`,
                            })),
                        },
                    }
                    : {}),
            },
            {
                "@type": "BreadcrumbList",
                "@id": `${BLOGS_URL}#breadcrumb`,
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
                    { "@type": "ListItem", position: 2, name: "Blogs", item: BLOGS_URL },
                ],
            },
        ],
    };

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
            <div className="mx-auto max-w-7xl">
                <nav aria-label="Breadcrumb" className="mb-4 text-sm text-gray-700">
                    <ol className="flex flex-wrap items-center gap-2">
                        <li><Link href="/" className="font-medium text-blue-700 hover:underline">Home</Link></li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" className="font-semibold text-gray-900">Blogs</li>
                    </ol>
                </nav>

                <header className="mb-8 text-center">
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Blogs</h1>
                    <p className="mx-auto mt-3 max-w-2xl text-gray-700">Guides, tips and updates for everyday PDF work.</p>
                </header>

                {labels.length > 0 && (
                    <ul className="mb-8 flex flex-wrap justify-center gap-2" aria-label="Topics">
                        {labels.map(({ label, count }) => (
                            <li key={label}>
                                <Link href={`/blogs/label/${encodeURIComponent(label)}`} className="rounded-full border border-gray-300 bg-white px-3 py-1 text-sm text-gray-800 hover:border-red-400">
                                    {label} ({count})
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}

                {posts.length === 0 ? (
                    <p className="text-center text-gray-700">No articles yet. Please check back soon.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {posts.map((post) => <BlogCard key={post.id} post={post} />)}
                    </div>
                )}
            </div>
        </main>
    );
}