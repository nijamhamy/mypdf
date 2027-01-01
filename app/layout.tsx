import { SITE as siteConfig } from "@/lib/site";
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { GoogleAnalytics } from '@next/third-parties/google';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import PageNavigationSpinner from '@/components/PageNavigationSpinner';
import { LanguageProvider } from '@/components/LanguageProvider';
import './globals.css';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

const SITE_URL = siteConfig.url;
const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const GSC_VERIFICATION = process.env.NEXT_PUBLIC_GSC_VERIFICATION;
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

const DEFAULT_TITLE = 'Free Online PDF Tools – Merge, Split, Compress & Convert';
const DEFAULT_DESC =
  'Use free online PDF tools to merge, split, compress, rotate, watermark, number and convert PDF files. Private browser-based tools with no signup.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: `${DEFAULT_TITLE} | mypdf.site`,
    template: '%s | mypdf.site',
  },
  description: DEFAULT_DESC,
  applicationName: 'mypdf.site',

  icons: {
    icon: [
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
      { url: '/favicon.ico', sizes: '32x32' },
    ],
    apple: [{ url: '/apple-icon.png', type: 'image/png', sizes: '180x180' }],
  },

  authors: [{ name: 'mypdf.site', url: SITE_URL }],
  creator: 'mypdf.site',
  publisher: 'mypdf.site',

  // NOTE: no global `alternates.canonical` here. Each page sets its own.

  openGraph: {
    type: 'website',
    siteName: 'mypdf.site',
    locale: 'en_US',
    title: `${DEFAULT_TITLE} | mypdf.site`,
    description:
      'Merge, split, compress, rotate, watermark, number and convert PDFs free in your browser. No signup. Files are not uploaded to our server for processing.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'mypdf.site – Free Online PDF Tools' }],
  },

  twitter: {
    card: 'summary_large_image',
    title: 'Free Online PDF Tools | mypdf.site',
    description: 'Merge, split, compress and convert PDFs free in your browser. Private, fast and no signup.',
    images: ['/og-image.png'],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },

  alternates: {
    types: { 'application/rss+xml': `${SITE_URL}/feed.xml` },
  },

  ...(GSC_VERIFICATION ? { verification: { google: GSC_VERIFICATION } } : {}),
  ...(ADSENSE_CLIENT ? { other: { 'google-adsense-account': ADSENSE_CLIENT } } : {}),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563eb',
};

const siteJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'mypdf.site',
      alternateName: 'MyPDF',
      url: SITE_URL,
      inLanguage: ['en', 'ar', 'ta', 'es', 'fr', 'hi', 'de', 'pt'],
      description:
        'Free online PDF tools to merge, split, compress, rotate, watermark, number and convert PDF files without uploading them.',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'mypdf.site',
      url: SITE_URL,
      logo: `${SITE_URL}/icon.png`,
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Keep as a plain <script>: next/script adds data-nscript, which AdSense warns about */}
        {ADSENSE_CLIENT && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
            crossOrigin="anonymous"
          />
        )}
      </head>

      <body className={`${inter.className} bg-gray-50 text-gray-900 flex flex-col min-h-screen antialiased`}>
        <LanguageProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100] focus:bg-white focus:text-red-700 focus:font-semibold focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg"
          >
            Skip to main content
          </a>

          <Navbar />
          <div id="main-content" tabIndex={-1} className="flex-grow">
            {children}
          </div>
          <Footer />
          <PageNavigationSpinner />
        </LanguageProvider>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd).replace(/</g, '\\u003c') }}
        />

        {GA_ID && <GoogleAnalytics gaId={GA_ID} />}
      </body>
    </html>
  );
}
