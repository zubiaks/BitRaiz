import type { Metadata, Viewport } from 'next';
import './globals.css';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import AnalyticsConsentProvider from '@/components/analytics/AnalyticsConsentProvider';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
  : new URL('http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: 'Camada Zero',
    template: '%s · Camada Zero',
  },
  description:
    'Plataforma comunitária de informática com artigos, recursos e laboratórios práticos em português europeu.',
  applicationName: 'Camada Zero',
  authors: [{ name: 'Zubiaks' }],
  creator: 'Zubiaks',
  keywords: [
    'informática',
    'Linux',
    'redes',
    'Git',
    'laboratórios',
    'recursos técnicos',
    'português europeu',
  ],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: 'website',
    locale: 'pt_PT',
    siteName: 'Camada Zero',
    title: 'Camada Zero',
    description:
      'Conhecimento técnico, ferramentas verificadas e laboratórios práticos.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Camada Zero',
    description:
      'Conhecimento técnico, ferramentas verificadas e laboratórios práticos.',
  },
};

export const viewport: Viewport = {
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
