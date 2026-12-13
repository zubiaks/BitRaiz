import { formatDateLong } from "@/lib/date";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import MarkdownContent from "@/components/wiki/MarkdownContent";
import { getWikiArticle, getWikiArticles } from "@/lib/wiki";
import ArticleReadStatus from "@/components/personal/ArticleReadStatus";
import ArticleReadWatcher from "@/components/personal/ArticleReadWatcher";
import FavouriteButton from "@/components/personal/FavouriteButton";
import VisitTracker from "@/components/personal/VisitTracker";
import EditorialStatus from "@/components/legal/EditorialStatus";
import styles from "./WikiArticle.module.css";

type Props = {
  params: Promise<{ slug: string[] }>;
};

// ··· Deduplicates getWikiArticle() between generateMetadata and the page.
// Next.js render passes share a React cache — this makes the DB/FS hit once
// per request instead of twice.
const getArticle = cache(getWikiArticle);

export async function generateStaticParams() {
  const articles = await getWikiArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);

  if (!a) {
    // ··· 404 slug — tell crawlers not to index it.
    return {
      title: "Artigo não encontrado",
      robots: { index: false, follow: false },
    };
  }

  const canonical = `/wiki/${slug.join("/")}`;

  return {
    title: a.title,
    description: a.description,
    keywords: a.tags,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "pt_PT",
      url: canonical,
      title: `${a.title} · BitRaiz`,
      description: a.description,
      siteName: "BitRaiz",
      // ··· `article:modified_time` is what social platforms surface as
      // "updated X ago" on the card.
      modifiedTime: a.updatedAt,
      section: a.category,
      tags: a.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${a.title} · BitRaiz`,
      description: a.description,
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();

  const href = `/wiki/${slug.join("/")}`;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: a.title,
    description: a.description,
    dateModified: a.updatedAt,
    inLanguage: "pt-PT",
    articleSection: a.category,
    keywords: a.tags.join(", "),
    author: { "@type": "Person", name: "Zubiaks" },
    publisher: { "@type": "Organization", name: "BitRaiz" },
    mainEntityOfPage: { "@type": "WebPage", "@id": href },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Wiki", item: "/wiki" },
      { "@type": "ListItem", position: 3, name: a.title, item: href },
    ],
  };

  // ··· Um id por artigo: dois artigos nunca partilham marcador, e o id é
  // estável entre renders para o observador não ser recriado.
  const readMarkerId = `fim-do-artigo-${a.slug.join("-")}`;

  return (
    <>
      <VisitTracker kind="artigo" slug={a.slug.join("/")} />
      <script
        type="application/ld+json"

        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"

        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className={`container ${styles.article}`}>
        {/* ··· Breadcrumb is site navigation, not article content — moved
            outside <article> and converted to a proper <ol>. */}
        <nav aria-label="Navegação estrutural" className="breadcrumb">
          <ol>
            <li>
              <Link href="/">Início</Link>
            </li>
            <li>
              <Link href="/wiki">Wiki</Link>
            </li>
            <li aria-current="page">{a.title}</li>
          </ol>
        </nav>

        <article>
          <header>
            <p className="eyebrow">{a.category}</p>
            <h1>{a.title}</h1>
            <p className="lead">{a.description}</p>

            <EditorialStatus
              author={a.author}
              reviewer={a.reviewer}
              reviewedAt={a.reviewedAt}
            />

            <div className={styles.actions}>
              <FavouriteButton
                kind="artigo"
                slug={a.slug.join("/")}
                title={a.title}
              />
              <ArticleReadStatus slug={a.slug.join("/")} title={a.title} />
            </div>

            <dl className={styles.details}>
              <div>
                <dt>Dificuldade</dt>
                <dd>{a.difficulty}</dd>
              </div>
              <div>
                <dt>Atualizado</dt>
                <dd>
                  <time dateTime={a.updatedAt}>
                    {formatDateLong(a.updatedAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Autor</dt>
                <dd>{a.author}</dd>
              </div>
              {a.reviewer && (
                <div>
                  <dt>Revisor</dt>
                  <dd>{a.reviewer}</dd>
                </div>
              )}
              {a.reviewedAt && (
                <div>
                  <dt>Revisado em</dt>
                  <dd>
                    <time dateTime={a.reviewedAt}>
                      {formatDateLong(a.reviewedAt)}
                    </time>
                  </dd>
                </div>
              )}
              <div>
                <dt>Etiquetas</dt>
                <dd>
                  {/* ··· Real list so screen readers announce "list, 3 items"
                      instead of "linux comma redes comma git". */}
                  <ul className={styles.tags}>
                    {a.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>
          </header>

          <MarkdownContent source={a.content} />

          {/* ··· Fim do texto: quando este marcador entra no ecrã, o artigo
              conta como lido. Ver ArticleReadWatcher. */}
          <div id={readMarkerId} aria-hidden="true" />
          <ArticleReadWatcher targetId={readMarkerId} slug={a.slug.join("/")} />

          <footer className={styles.footer}>
            <Link href="/wiki">← Voltar à Wiki</Link>
          </footer>
        </article>
      </div>
    </>
  );
}
