/** Página de entrada da Wiki pública. */
import type { Metadata } from 'next';
import Link from 'next/link';
import WikiSearch, { type WikiSearchArticle } from '@/components/wiki/WikiSearch';
import { getWikiArticles } from '@/lib/wiki';
import styles from './WikiPage.module.css';

// ··· The wiki list is not user-specific — an ISR shell refreshed hourly
// gives you cheap static delivery without stale content. Tune to taste.
export const revalidate = 3600;

// ··· Per-page OG/Twitter is mandatory: Next only inherits `openGraph`
// from the root layout, so without this a shared /wiki link previews
// as "Camada Zero" regardless of the page title.
export const metadata: Metadata = {
  title: 'Núcleo — Wiki pública',
  description:
    'Pesquisa e explora a base pública de conhecimento informático do Camada Zero.',
  alternates: { canonical: '/wiki' },
  openGraph: {
    type: 'website',
    locale: 'pt_PT',
    url: '/wiki',
    title: 'Núcleo — Wiki pública · Camada Zero',
    description:
      'Pesquisa e explora a base pública de conhecimento informático do Camada Zero.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Núcleo — Wiki pública · Camada Zero',
    description:
      'Pesquisa e explora a base pública de conhecimento informático do Camada Zero.',
  },
};

export default async function WikiPage() {
  const articles = await getWikiArticles();

  const searchable: WikiSearchArticle[] = articles.map((a) => ({
    title: a.title,
    description: a.description,
    category: a.category,
    difficulty: a.difficulty,
    tags: a.tags,
    updatedAt: a.updatedAt,
    href: `/wiki/${a.slug.join('/')}`,
  }));

  // ··· Unique category count is cheap and user-friendly.
  const categoryCount = new Set(articles.map((a) => a.category)).size;

  // ··· BreadcrumbList structured data — search engines and some social
  // scrapers render this in the SERP. Only a couple of lines of JSON.
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: '/' },
      { '@type': 'ListItem', position: 2, name: 'Wiki', item: '/wiki' },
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
        {/* ··· Landmark + list gives AT users a clear "where am I" cue. */}
        <nav aria-label="Caminho" className={styles.breadcrumb}>
          <ol>
            <li>
              <Link href="/">Início</Link>
            </li>
            <li aria-current="page">Wiki</li>
          </ol>
        </nav>

        <p className="eyebrow">Núcleo — Wiki pública</p>
        <h1>Aprender informática por camadas</h1>
        <p className="lead">
          Pesquisa guias claros e organizados por áreas, escritos para
          técnicos e não técnicos.
        </p>

        {articles.length > 0 && (
          <ul className={styles.stats} aria-label="Estado da wiki">
            <li>
              <strong>{articles.length}</strong>
              <span>{articles.length === 1 ? 'artigo' : 'artigos'}</span>
            </li>
            <li>
              <strong>{categoryCount}</strong>
              <span>{categoryCount === 1 ? 'área' : 'áreas'}</span>
            </li>
          </ul>
        )}
      </header>

      {/* ··· If WikiSearch already renders a friendly empty state, drop
          the branch below. Kept as a safety net for now. */}
      {articles.length === 0 ? (
        <p className={styles.emptyState}>
          A wiki ainda não tem artigos publicados. Volta em breve.
        </p>
      ) : (
        <WikiSearch articles={searchable} />
      )}
    </div>
  );
}