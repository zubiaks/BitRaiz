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

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string[] }>;
};

const getArticle = cache(getWikiArticle);

function estimateReadingMinutes(markdown: string): number {
  const plainText = markdown
    .replace(/```[\s\(\S\)]*?```/g, " ")
    .replace(/[#>*_`\-[\]()]/g, " ")
    .trim();
  if (!plainText) return 1;
  const words = plainText.split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

export async function generateStaticParams() {
  const articles = await getWikiArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);

  if (!a) {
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
  const [a, allArticles] = await Promise.all([
    getArticle(slug),
    getWikiArticles(),
  ]);
  if (!a) notFound();

  const currentSlug = a.slug.join("/");
  const href = `/wiki/${slug.join("/")}`;
  const readingMinutes = estimateReadingMinutes(a.content);

  // Seleciona até três artigos relacionados (priorizando mesma categoria + etiquetas em comum).
  const tagSet = new Set(a.tags);
  const relatedArticles = allArticles
    .filter((candidate) => candidate.slug.join("/") !== currentSlug)
    .map((candidate) => {
      const sameCategory = candidate.category === a.category ? 2 : 0;
      const sharedTags = candidate.tags.filter((t) => tagSet.has(t)).length;
      return { candidate, score: sameCategory + sharedTags };
    })
    .filter((entry) => entry.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)
    .map((entry) => entry.candidate);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: a.title,
    description: a.description,
    dateModified: a.updatedAt,
    inLanguage: "pt-PT",
    articleSection: a.category,
    keywords: a.tags.join(", "),
    author: { "@type": "Person", name: a.author || "Zubiaks" },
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

  const readMarkerId = `fim-do-artigo-${a.slug.join("-")}`;

  return (
    <>
      <VisitTracker kind="artigo" slug={currentSlug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className={`container ${styles.article}`}>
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
                slug={currentSlug}
                title={a.title}
              />
              <ArticleReadStatus slug={currentSlug} title={a.title} />
            </div>

            <dl className={styles.details}>
              <div>
                <dt>Dificuldade</dt>
                <dd>{a.difficulty}</dd>
              </div>
              <div>
                <dt>Leitura</dt>
                <dd>~{readingMinutes} min</dd>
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
                  <dt>Revisto em</dt>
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

          <div id={readMarkerId} aria-hidden="true" />
          <ArticleReadWatcher targetId={readMarkerId} slug={currentSlug} />

          {relatedArticles.length > 0 && (
            <section
              className={styles.related}
              aria-labelledby="wiki-related-title"
            >
              <h2 id="wiki-related-title">Continuar a explorar</h2>
              <div className={styles.relatedGrid}>
                {relatedArticles.map((item) => (
                  <Link
                    key={item.slug.join("/")}
                    href={`/wiki/${item.slug.join("/")}`}
                    className={styles.relatedCard}
                  >
                    <small>{item.category}</small>
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <footer className={styles.footer}>
            <Link
              className={styles.backLink}
              href={`/forum/novo?category=labs-wiki&title=${encodeURIComponent(`Discussão: ${a.title}`)}`}
            >
              Discutir este artigo no Fórum →
            </Link>{" "}
            <Link href="/wiki" className={styles.backLink}>
              ← Voltar à Wiki
            </Link>
          </footer>
        </article>
      </div>
    </>
  );
}
