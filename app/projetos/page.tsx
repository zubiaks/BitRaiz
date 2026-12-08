/** Entrada preparada do módulo Projetos. */
import type { Metadata } from 'next';
import Link from 'next/link';
import EmptyState from '@/components/ui/EmptyState';
import styles from './page.module.css';

// ··· "Em preparação" pages are exactly what triggers Soft-404 signals in
// Search Console. Keep the page unindexed, but let crawlers follow the
// "Consultar Recursos" link so /recursos doesn't lose equity. Remove
// `robots` on the same commit you enable the first real project.
export const metadata: Metadata = {
  title: 'Projetos',
  description:
    'Projetos com contexto e autoria: objetivos, tecnologias, estado, ' +
    'licença e contribuições. Área em preparação.',
  alternates: { canonical: '/projetos' },
  robots: { index: false, follow: true },
  openGraph: {
    type: 'website',
    locale: 'pt_PT',
    url: '/projetos',
    title: 'Projetos · Camada Zero',
    description:
      'Projetos com contexto e autoria: objetivos, tecnologias, estado, ' +
      'licença e contribuições. Área em preparação.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Projetos · Camada Zero',
    description:
      'Projetos com contexto e autoria: objetivos, tecnologias, estado, ' +
      'licença e contribuições. Área em preparação.',
  },
};

export default function Page() {
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: '/' },
      { '@type': 'ListItem', position: 2, name: 'Projetos', item: '/projetos' },
    ],
  };

  return (
    <div className={`container ${styles.page}`}>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <header className={styles.hero}>
        <p className="eyebrow">Oficina — Em preparação</p>
        <h1>Projetos com contexto e autoria</h1>
        <p className="lead">
          Objetivos, tecnologias, estado, licença e contribuições.
        </p>
      </header>

      <EmptyState
        title="Ainda não existem conteúdos publicados"
        description="A área será aberta apenas com conteúdos completos e testados."
      >
        <Link href="/recursos">
          Consultar Recursos <span aria-hidden="true">→</span>
        </Link>
      </EmptyState>
    </div>
  );
}