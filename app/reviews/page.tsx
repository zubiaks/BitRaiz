/** Página de entrada dos Reviews — análises com veredito e ferramentas verificadas. */
import type { Metadata } from "next";
import { ReviewsIllustration } from "@/components/Illustrations";
import AreaHeader from "@/components/layout/AreaHeader";
import { getReviews } from "@/lib/reviews";
import styles from "./ReviewsPage.module.css";

export const revalidate = 3600;

const DESCRIPTION =
  "Análises e vereditos sobre ferramentas, serviços e sistemas, escritos pela comunidade BitRaiz em português europeu.";

export const metadata: Metadata = {
  title: "Reviews · BitRaiz",
  description: DESCRIPTION,
  alternates: { canonical: "/reviews" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/reviews",
    title: "Reviews · BitRaiz",
    description: DESCRIPTION,
    images: [
      {
        url: "/og/reviews.svg",
        width: 1200,
        height: 630,
        alt: "Reviews · BitRaiz",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Reviews · BitRaiz",
    description: DESCRIPTION,
    images: ["/og/reviews.svg"],
  },
};

const VERDICT_LABELS: Record<string, string> = {
  recommended: "Recomendado",
  worth_with_caveats: "Vale com ressalvas",
  wait_for_updates: "Esperar atualizações",
  skip: "Evitar",
};

export default async function ReviewsPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Reviews", item: "/reviews" },
    ],
  };

  const reviews = await getReviews();
  const publishedReviews = reviews.filter((r) => r.status === "published");

  return (
    <div className={`container ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <AreaHeader
        area="reviews"
        title="Análises com veredito"
        description={
          "Ferramentas, serviços e sistemas analisados com critério. Cada review termina com um veredito claro: recomendado, com reservas ou não recomendado."
        }
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Reviews", href: "/reviews" },
        ]}
      />

      <div className={`${styles.heroWrapper} animateIn delay-1`}>
        <div className={styles.heroCopy}>
          <p className="eyebrow">Verificação — Reviews</p>
          <h1 className={styles.heroTitle}>
            O que vale a pena usar (e o que não vale).
          </h1>
          <p className="lead">
            Análises técnicas com veredito claro, baseadas em uso real. Sem
            patrocínio, sem patrocínio disfarçado, sem jargão desnecessário.
          </p>
        </div>
        <div className={styles.heroIllustration}>
          <ReviewsIllustration size={360} />
        </div>
      </div>

      {publishedReviews.length > 0 ? (
        <section aria-label="Análises recentes">
          <ul className={styles.reviews}>
            {publishedReviews.map((review) => {
              const slug = review.slug.join("/");
              const readingMinutes = review.readingTimeMinutes || 1;
              const verdictLabel =
                VERDICT_LABELS[review.verdict] ?? review.verdict;
              return (
                <li key={slug} className={styles.review}>
                  <div className={styles.reviewTop}>
                    <span className={styles.category}>
                      {review.subjectCategory}
                    </span>
                    <span
                      className={styles.verdict}
                      data-verdict={review.verdict}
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
                  </div>
                  <h2>
                    <a href={`/reviews/${slug}`}>{review.title}</a>
                  </h2>
                  <p className={styles.excerpt}>{review.description}</p>
                  <div className={styles.reviewMeta}>
                    <span>
                      Pontuação {review.score.toFixed(1)} / 10 · Leitura de{" "}
                      {readingMinutes} min
                    </span>
                    <a href={`/reviews/${slug}`}>Ler análise →</a>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <p className={styles.emptyState}>
        <strong>Ainda não há reviews publicados.</strong>
        <br />
        As primeiras análises aparecem aqui assim que forem validadas. Queres
        escrever uma? Visita a página de
        <a href="/contribuir">Contribuir</a>.
      </p>
    </div>
  );
}
