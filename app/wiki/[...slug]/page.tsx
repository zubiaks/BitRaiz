import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import MarkdownContent from '@/components/wiki/MarkdownContent';
import { getWikiArticle, getWikiArticles } from '@/lib/wiki';

type Props = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
  const articles = await getWikiArticles();
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getWikiArticle(slug);
  if (!article) return { title: 'Artigo não encontrado' };
  return { title: article.title, description: article.description };
}

export default async function WikiArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getWikiArticle(slug);
  if (!article) notFound();

  return (
    <article className="container wiki-article">
      <nav aria-label="Navegação estrutural" className="breadcrumbs"><Link href="/">Início</Link><span>/</span><Link href="/wiki">Wiki</Link><span>/</span><span aria-current="page">{article.title}</span></nav>
      <header>
        <p className="eyebrow">{article.category}</p>
        <h1>{article.title}</h1>
        <p className="lead">{article.description}</p>
        <dl className="wiki-details">
          <div><dt>Dificuldade</dt><dd>{article.difficulty}</dd></div>
          <div><dt>Atualizado</dt><dd><time dateTime={article.updatedAt}>{new Intl.DateTimeFormat('pt-PT').format(new Date(article.updatedAt))}</time></dd></div>
          <div><dt>Etiquetas</dt><dd>{article.tags.join(', ')}</dd></div>
        </dl>
      </header>
      <MarkdownContent source={article.content} />
      <footer className="wiki-article-footer"><p>Encontraste um erro? A futura área comunitária permitirá propor correções. Por agora, utiliza os canais do projeto.</p><Link href="/wiki">← Voltar à Wiki</Link></footer>
    </article>
  );
}
