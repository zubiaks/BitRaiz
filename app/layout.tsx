import type { Metadata, Viewport } from 'next';
import './globals.css';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import AnalyticsConsentProvider from '@/components/analytics/AnalyticsConsentProvider';

// ··· Wrap env parsing — `new URL('')` / malformed values throw at module
// scope, which breaks the whole build. Fall back safely.
function resolveSiteUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return new URL('http://localhost:3000');
  try {
    return new URL(raw);
  } catch {
    console.warn(
      `[layout] NEXT_PUBLIC_SITE_URL is not a valid URL: "${raw}". Falling back to localhost.`,
    );
    return new URL('http://localhost:3000');
  }
}

const siteUrl = resolveSiteUrl();

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: 'Camada Zero',
    template: '%s · Camada Zero',
  },
  description:
    'Plataforma comunitária de informática com artigos, recursos e laboratórios práticos em português europeu.',
  applicationName: 'Camada Zero',
  authors: [{ name: 'Zubiaks', url: siteUrl.toString() }],
  creator: 'Zubiaks',
  publisher: 'Zubiaks',
  keywords: [
    'informática',
    'Linux',
    'redes',
    'Git',
    'laboratórios',
    'recursos técnicos',
    'português europeu',
  ],
  // ··· Explicit canonical on the root layout so child pages inherit
  // a well-formed base if they don't override.
  alternates: {
    canonical: '/',
  },
  // ··· Stop iOS Safari from turning numeric strings into phone links
  // and e-mail strings into mailto links. Very important on doc pages.
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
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
  openGraph: {
    type: 'website',
    locale: 'pt_PT',
    siteName: 'Camada Zero',
    // ··· Explicit URL so OG scrapers don't depend on metadataBase.
    url: '/',
    title: 'Camada Zero',
    description:
      'Conhecimento técnico, ferramentas verificadas e laboratórios práticos.',
    // ··· Replace with your real asset path. Placeholder is fine but the
    // key must exist, otherwise social cards fall back to a grey box.
    images: [
      {
        url: '/og/camada-zero.png',
        width: 1200,
        height: 630,
        alt: 'Camada Zero — conhecimento técnico sem ruído',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    // ··· Update to your handle once you have one.
    site: '@camadazero',
    creator: '@camadazero',
    title: 'Camada Zero',
    description:
      'Conhecimento técnico, ferramentas verificadas e laboratórios práticos.',
    images: ['/og/camada-zero.png'],
  },
  // ··· If favicons live in app/, Next.js picks them up automatically;
  // declaring icons here documents the contract for reviewers.
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark',
  themeColor: '#07111f',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-PT" suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#conteudo">
          Saltar para o conteúdo principal
        </a>
        <SiteHeader />
        <main id="conteudo">{children}</main>
        <SiteFooter />
        <AnalyticsConsentProvider />
      </body>
    </html>
  );
}