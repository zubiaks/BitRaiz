import type { Metadata } from 'next';
import WikiSearch, { type WikiSearchArticle } from '@/components/wiki/WikiSearch';
import { getWikiArticles } from '@/lib/wiki';

export const metadata: Metadata = {
  title: 'Núcleo — Wiki pública',
  description: 'Pesquisa e explora a base pública de conhecimento informático do Camada Zero.',
};

export default async function WikiPage() {
  const articles = await getWikiArticles();
  const searchableArticles: WikiSearchArticle[] = articles.map((article) => ({
    title: article.title,
    description: article.description,
    category: article.category,
    difficulty: article.difficulty,
    tags: article.tags,
    updatedAt: article.updatedAt,
    href: `/wiki/${article.slug.join('/')}`,
  }));

  return (
    <div className="container wiki-page">
      <header className="wiki-hero">
        <p className="eyebrow">Núcleo — Wiki pública</p>
        <h1>Aprender informática por camadas</h1>
        <p className="lead">Pesquisa guias claros e organizados por áreas. Cada artigo pode crescer sem ficar preso à interface do site.</p>
      </header>
      <WikiSearch articles={searchableArticles} />
    </div>
  );
}
