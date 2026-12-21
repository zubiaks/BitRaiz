/**
 * BitRaiz — Detalhe de uma análise (/reviews/[slug]).
 *
 * Responsabilidade:
 * - Carregar a análise editorial por slug;
 * - Renderizar com cartão de veredito, pontuação e prós/contras;
 * - Mostrar contexto de teste e divulgação (transparência).
 */

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import MarkdownContent from "@/components/wiki/MarkdownContent";
import EditorialStatus from "@/components/legal/EditorialStatus";
import { getReview, getReviews } from "@/lib/reviews";
import styles from "./ReviewArticle.module.css";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string[] }>;
};

const VERDICT_LABELS: Record<string, string> = {
  recommended: "Recomendado",
  worth_with_caveats: "Vale com ressalvas",
  wait_for_updates: "Esperar atualizações",
  skip: "Evitar",
};

const getReviewCached = cache(getReview);

export async function generateStaticParams() {
  const reviews = await getReviews();
  return reviews
    .filter((r) => r.status === "published")
    .map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const review = await getReviewCached(slug);

  if (!review) {
    return {
      title: "Análise não encontrada",
      robots: { index: false, follow: false },
    };
  }

  const canonical = `/reviews/${slug.join("/")}`;

  return {
    title: review.title,
    description: review.description,
    keywords: review.tags,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "pt_PT",
      url: canonical,
      title: `${review.title} · BitRaiz`,
      description: review.description,
      siteName: "BitRaiz",
      modifiedTime: review.updatedAt,
      section: review.kind,
      tags: review.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${review.title} · BitRaiz`,
      description: review.description,
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [review, allReviews] = await Promise.all([
    getReviewCached(slug),
    getReviews(),
  ]);
  if (!review) notFound();

  const currentSlug = review.slug.join("/");
  const href = `/reviews/${slug.join("/")}`;
  const published = review.status === "published";
  const verdictLabel = VERDICT_LABELS[review.verdict] ?? review.verdict;

  const tagSet = new Set(review.tags);
  const relatedReviews = allReviews
    .filter(
      (candidate) =>
        candidate.status === "published" &&
        candidate.slug.join("/") !== currentSlug,
    )
    .map((candidate) => {
      const sameCategory =
        candidate.subjectCategory === review.subjectCategory ? 2 : 0;
      const sharedTags = candidate.tags.filter((t) => tagSet.has(t)).length;
      return { candidate, score: sameCategory + sharedTags };
    })
    .filter((entry) => entry.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)
    .map((entry) => entry.candidate);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: {
      "@type": "Thing",
      name: review.subjectName,
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.score,
      bestRating: 10,
      worstRating: 0,
    },
    headline: review.title,
    description: review.description,
    datePublished: review.publishedAt,
    dateModified: review.updatedAt,
    inLanguage: "pt-PT",
    author: { "@type": "Person", name: review.author || "Zubiaks" },
    publisher: { "@type": "Organization", name: "BitRaiz" },
    mainEntityOfPage: { "@type": "WebPage", "@id": href },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Reviews", item: "/reviews" },
      { "@type": "ListItem", position: 3, name: review.title, item: href },
    ],
  };

  const readMarkerId = `fim-do-artigo-${review.slug.join("-")}`;

  return (
    <>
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
              <Link href="/reviews">Reviews</Link>
            </li>
            <li aria-current="page">{review.title}</li>
          </ol>
        </nav>

        <article>
          <header>
            {published ? null : (
              <p className={styles.statusDraft}>
                <strong>Estado editorial:</strong> {review.status}
              </p>
            )}
            <p className="eyebrow">Análise · {review.subjectCategory}</p>
            <h1>{review.title}</h1>
            {review.subtitle && <p className="lead">{review.subtitle}</p>}

            <EditorialStatus author={review.author} reviewer="" reviewedAt="" />

            <section aria-labelledby="review-verdict-title">
              <h2 id="review-verdict-title" className="sr-only">
                Veredito da análise
              </h2>
              <div className={styles.verdictCard}>
                <div className={styles.verdictHead}>
                  <span
                    className={`${styles.verdictBadge} ${styles[`verdict-${review.verdict}`]}`}
                    aria-label={`Veredito: ${verdictLabel}`}
                  >
                    <span aria-hidden="true" className={styles.verdictIcon}>
                      {review.verdict === "recommended"
                        ? "●"
                        : review.verdict === "worth_with_caveats"
                          ? "◆"
                          : review.verdict === "wait_for_updates"
                            ? "◐"
                            : "✖"}
                    </span>
                    {verdictLabel}
                  </span>
                  <span className={styles.score}>
                    {review.score.toFixed(1)} <span> / 10</span>
                  </span>
                </div>
                {review.scoreBreakdown.length > 0 && (
                  <ul className={styles.scoreBreakdown}>
                    {review.scoreBreakdown.map((item) => (
                      <li key={item.label}>
                        <span className={styles.breakdownLabel}>
                          {item.label}
                        </span>
                        <span className={styles.breakdownValue}>
                          {item.score.toFixed(1)}
                        </span>
                        <span
                          className={styles.breakdownBar}
                          style={{ width: `${(item.score / 10) * 100}%` }}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                <div className={styles.verdictBody}>
                  <div className={styles.column}>
                    <h3>Prós</h3>
                    <ul>
                      {review.pros.length > 0 ? (
                        review.pros.map((pro) => <li key={pro}>{pro}</li>)
                      ) : (
                        <li className={styles.none}>—</li>
                      )}
                    </ul>
                  </div>
                  <div className={styles.column}>
                    <h3>Contras</h3>
                    <ul>
                      {review.cons.length > 0 ? (
                        review.cons.map((con) => <li key={con}>{con}</li>)
                      ) : (
                        <li className={styles.none}>—</li>
                      )}
                    </ul>
                  </div>
                </div>
                {review.disclosure && (
                  <p className={styles.disclosure}>
                    <strong>Transparência:</strong> {review.disclosure}
                  </p>
                )}
                {review.testedVersion || review.testedHardware ? (
                  <p className={styles.tested}>
                    Testado em:{" "}
                    {[review.testedVersion, review.testedHardware]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
              </div>
            </section>
          </header>

          <MarkdownContent source={review.body} />

          <div id={readMarkerId} aria-hidden="true" />

          {relatedReviews.length > 0 && (
            <section
              className={styles.related}
              aria-labelledby="review-related-title"
            >
              <h2 id="review-related-title">Continuar a explorar</h2>
              <div className={styles.relatedGrid}>
                {relatedReviews.map((item) => (
                  <Link
                    key={item.slug.join("/")}
                    href={`/reviews/${item.slug.join("/")}`}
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
            <Link href="/reviews" className={styles.backLink}>
              ← Voltar às Reviews
            </Link>
          </footer>
        </article>
      </div>
    </>
  );
}
