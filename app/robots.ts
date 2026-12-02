import { SITE as siteConfig } from "@/lib/site";
import type { MetadataRoute } from 'next';

const SITE_URL = siteConfig.url;

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            { userAgent: 'Mediapartners-Google', allow: '/' },
            { userAgent: '*', allow: '/', disallow: ['/api/'] },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}