import type { Metadata } from 'next';
import './globals.css';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import AnalyticsConsentProvider from '@/components/analytics/AnalyticsConsentProvider';

export const metadata: Metadata = {
  title: { default: 'Camada Zero', template: '%s · Camada Zero' },
  description: 'Plataforma comunitária de conhecimento informático.'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-PT">
      <body>
        <a className="skip-link" href="#conteudo">Saltar para o conteúdo principal</a>
        <SiteHeader />
        <main id="conteudo">{children}</main>
        <SiteFooter />
        <AnalyticsConsentProvider />
      </body>
    </html>
  );
}
