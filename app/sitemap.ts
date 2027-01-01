import { SITE as siteConfig } from "@/lib/site";
import type { MetadataRoute } from 'next';
import { TOOLS } from '@/lib/tools';
import { getAllPosts } from '@/lib/blog';


export const revalidate = 300;


const SITE_URL = siteConfig.url;


// Update a date only when that page's content really changes
const DEFAULT_DATE = '2026-10-01';
const PAGE_DATES: Record<string, string> = {
    '/': '2026-12-14',
    '/pdf-converter': '2026-12-14',
    '/features': '2026-11-22',
    '/feedback': '2026-11-22',
    '/support-project': '2026-12-14',
    '/contact': '2026-12-14',
    '/about': '2026-12-14',
    '/faq': '2026-12-14',
    '/merge-pdf': '2026-12-02',
    '/split-pdf': '2026-12-02',
    '/rotate-pdf': '2026-12-02',
    '/compress-pdf': '2026-12-02',
    '/edit-pdf': '2026-12-02',
    '/page-numbers': '2026-12-02',
    '/watermark-pdf': '2026-12-02',
    '/pdf-to-jpg': '2026-12-02',
    '/jpg-to-pdf': '2026-12-02',
    '/pdf-to-word': '2026-12-02',
    '/image-sheet': '2026-12-02',
    '/paperluma-scan': '2026-12-02',
    '/certificate-maker': '2026-12-02',
    '/qr-code-generator': '2026-12-02',
    '/invoice-maker': '2026-12-02',
    '/resume-cv-builder': '2026-12-02',
    '/flatten-pdf': '2026-12-02',
    '/ocr-pdf-image': '2026-12-02',
    '/sign-pdf': '2026-12-02',
    '/black-white-pdf': '2026-12-08',
    '/json-formatter': '2026-12-14',
    '/dark-mode-pdf': '2026-12-14',
    '/redact-pdf': '2026-12-14',
    '/compare-pdf': '2026-12-14',
    '/crop-pdf': '2026-12-14',
    '/booklet-nup-pdf': '2026-12-14',
    '/markdown-to-pdf': '2026-12-14',
    '/audio-converter': '2026-12-26',
    '/ai-prompt-studio': '2026-12-26',
    '/pdf-to-excel': '2026-12-30',
    '/sanitize-pdf': '2026-12-30',
    '/pdf-bookmarks': '2026-12-30',
    '/pdf-study-cards': '2026-12-30',
    '/deskew-pdf': '2027-01-02',
    '/ar': '2027-01-02',
    '/ta': '2027-01-02',
    '/es': '2027-01-02',
    '/fr': '2027-01-02',
    '/hi': '2027-01-02',
    '/de': '2027-01-02',
    '/pt': '2027-01-02',
};

const STATIC_PATHS = [
    '/', '/ar', '/ta', '/es', '/fr', '/hi', '/de', '/pt',
    '/pdf-converter', '/features', '/faq', '/about', '/contact',
    '/feedback', '/support-project', '/privacy', '/terms', '/disclaimer',
];

const HIGH_PRIORITY = new Set([
    '/', '/ar', '/ta', '/es', '/fr', '/hi', '/de', '/pt',
    '/pdf-to-word', '/pdf-to-excel', '/edit-pdf', '/merge-pdf', '/split-pdf',
    '/compress-pdf', '/pdf-to-jpg', '/jpg-to-pdf',
]);

const LOW_PRIORITY = new Set([
    '/privacy', '/terms', '/disclaimer', '/feedback', '/support-project',
]);

const TOOL_PATHS = new Set(TOOLS.map((t) => t.href.replace(/\/+$/, '')));


function toDate(value: string | null | undefined, fallback: Date): Date {
    if (!value) return fallback;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? fallback : d;
}

function xmlSafeImageUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed)) return null;
    return trimmed
        .replace(/&(?!(?:amp|lt|gt|quot|apos);)/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}


export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const epoch = new Date(0);


    // 1) Static and tool pages
    const seen = new Set<string>();
    const paths = [...STATIC_PATHS, ...TOOLS.map((t) => t.href)]
        .map((p) => p.replace(/\/+$/, '') || '/')
        .filter((p) => (seen.has(p) ? false : (seen.add(p), true)));


    const staticEntries: MetadataRoute.Sitemap = paths.map((path) => ({
        url: path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`,
        lastModified: new Date(PAGE_DATES[path] ?? DEFAULT_DATE),
        changeFrequency: path === '/' ? 'daily' : LOW_PRIORITY.has(path) ? 'monthly' : 'weekly',
        priority: path === '/' ? 1.0 : HIGH_PRIORITY.has(path) ? 0.9 : TOOL_PATHS.has(path) ? 0.8 : LOW_PRIORITY.has(path) ? 0.3 : 0.6,
    }));


    // 2) Blog pages (from Blogger). If the API fails, still serve the static sitemap.
    let posts: Awaited<ReturnType<typeof getAllPosts>>;
    try {
        posts = await getAllPosts();
    } catch (err) {
        console.error('[sitemap] getAllPosts failed:', err);
        return staticEntries;
    }


    const postEntries: MetadataRoute.Sitemap = posts.map((post) => {
        const safeImage = xmlSafeImageUrl(post.image);
        return {
            url: `${SITE_URL}/blogs/${post.slug}`,
            lastModified: toDate(post.updated ?? post.published, epoch),
            changeFrequency: 'monthly',
            priority: 0.8,
            ...(safeImage ? { images: [safeImage] } : {}),
        };
    });


    const newest = posts.reduce<Date>((max, p) => {
        const d = toDate(p.updated ?? p.published, epoch);
        return d > max ? d : max;
    }, epoch);


    const blogIndex: MetadataRoute.Sitemap = [
        {
            url: `${SITE_URL}/blogs`,
            lastModified: newest.getTime() > 0 ? newest : new Date(DEFAULT_DATE),
            changeFrequency: 'daily',
            priority: 0.7,
        },
    ];


    // Thin /blogs/label/* archive pages are intentionally excluded from the sitemap
    // and marked noindex,follow so crawl budget stays focused on tool pages and full articles.
    return [...staticEntries, ...blogIndex, ...postEntries];
}
