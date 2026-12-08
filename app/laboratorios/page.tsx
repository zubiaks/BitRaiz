/**
 * Camada Zero — Página principal dos Laboratórios.
 *
 * Responsabilidade:
 * - Carregar laboratórios publicados;
 * - Disponibilizar dados seguros ao componente interativo;
 * - Apresentar o estado real do módulo.
 */

import type { Metadata } from 'next';
import LabSearch, { type SearchableLab } from '@/components/labs/LabSearch';
import { getLabs } from '@/lib/labs';
import styles from './page.module.css';

// ··· Same ISR strategy as the wiki index — the list is public and can
// tolerate an hour of staleness.
export const revalidate = 3600;

// ··· Per-page OG/Twitter is required — Next.js doesn't inherit openGraph
// from the root layout once you define `metadata` here.
export const metadata: Metadata = {
  title: 'Laboratórios',
  description:
    'Laboratórios guiados de Linux, Git e Redes com pré-requisitos, validação e segurança.',
  alternates: { canonical: '/laboratorios' },
  openGraph: {
    type: 'website',
    locale: 'pt_PT',
    url: '/laboratorios',
    title: 'Laboratórios · Camada Zero',
    description:
      'Laboratórios guiados de Linux, Git e Redes com pré-requisitos, validação e segurança.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Laboratórios · Camada Zero',
    description:
      'Laboratórios guiados de Linux, Git e Redes com pré-requisitos, validação e segurança.',
  },
};

// ··· Format minutes as "1 h 30 min" / "45 min" / "0 min". Prevents
// Math.round() from lying about small totals.
function formatDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0 min';
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

export default async function LabsPage() {
  const allLabs = await getLabs();

  // ··· Sort so featured labs surface first, then most recently updated.
  const publishedLabs = allLabs
    .filter((lab) => lab.status === 'Publicado')
    .sort((a, b) => {
      if (!!b.featured !== !!a.featured) return Number(b.featured) - Number(a.featured);
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });

  const searchableLabs: SearchableLab[] = publishedLabs.map((lab) => ({
    id: lab.id,
    title: lab.title,
    description: lab.description,
    category: lab.category,
    difficulty: lab.difficulty,
    estimatedTime: lab.estimatedTime,
    status: lab.status,
    featured: lab.featured,
    tags: lab.tags,
    prerequisitesCount: lab.prerequisites.length,
    href: `/laboratorios/${lab.slug.join('/')}`,
    updatedAt: lab.updatedAt,
  }));

  const categories = new Set(publishedLabs.map((lab) => lab.category));
  const totalMinutes = publishedLabs.reduce(
    (total, lab) => total + lab.estimatedTime,
    0,
  );

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Laboratórios · Camada Zero',
    description:
      'Laboratórios guiados de Linux, Git e Redes com pré-requisitos, validação e segurança.',
    inLanguage: 'pt-PT',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: searchableLabs.length,
      itemListElement: searchableLabs.map((lab, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'LearningResource',
          name: lab.title,
          description: lab.description,
          educationalLevel: lab.difficulty,
          timeRequired: `PT${lab.estimatedTime}M`,
          url: lab.href,
          learningResourceType: 'Laboratory',
        },
      })),
    },
  };

  return (
    <div className={`container ${styles.page}`}>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />

      <header className={styles.hero}>
        <div>
          <p className="eyebrow">Lab Zero — Aprender fazendo</p>
          <h1>Experimenta. Valida. Evolui.</h1>
          <p className="lead">
            Atividades práticas com contexto, passos verificáveis, precauções de
            segurança e uma forma clara de confirmar o resultado.
          </p>
        </div>

        {/* ··· <dl> has no landmark role, so aria-label is ignored by most
            ATs. Wrap it in <section aria-labelledby> with an sr-only h2. */}
        <section aria-labelledby="labs-stats-title">
          <h2 id="labs-stats-title" className="sr-only">
            Estatísticas dos laboratórios
          </h2>
          <dl className={styles.stats}>
            <div>
              <dt>Laboratórios</dt>
              <dd>{publishedLabs.length}</dd>
            </div>
            <div>
              <dt>Categorias</dt>
              <dd>{categories.size}</dd>
            </div>
            <div>
              <dt>Prática guiada</dt>
              <dd>{formatDuration(totalMinutes)}</dd>
            </div>
          </dl>
        </section>
      </header>

      {publishedLabs.length === 0 ? (
        <p className={styles.emptyState}>
          Ainda não há laboratórios publicados. Estamos a validar os primeiros
          conteúdos — volta em breve.
        </p>
      ) : (
        <LabSearch labs={searchableLabs} />
      )}
    </div>
  );
}