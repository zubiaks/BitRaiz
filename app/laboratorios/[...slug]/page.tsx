/** BitRaiz — Página individual de laboratório no App Router. */

import { formatDateLong } from "@/lib/date";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import MarkdownContent from "@/components/wiki/MarkdownContent";
import { getLab, getLabs } from "@/lib/labs";
import { getWikiArticles } from "@/lib/wiki";
import { getResources } from "@/lib/resources";
import FavouriteButton from "@/components/personal/FavouriteButton";
import LabProgress from "@/components/personal/LabProgress";
import VisitTracker from "@/components/personal/VisitTracker";
import EditorialStatus from "@/components/legal/EditorialStatus";
import styles from "./LabDetail.module.css";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string[] }>;
};

const getLabCached = cache(getLab);

function makeMatcher(references: readonly string[]) {
  const keys = new Set<string>();
  for (const ref of references) {
    keys.add(ref);
    keys.add(ref.replace(/^(article|resource|lab)-/, ""));
  }
  return (id: string | undefined, slug: string[]) => {
    const last = slug[slug.length - 1];
    if (keys.has(slug.join("/"))) return true;
    if (last && keys.has(last)) return true;
    if (id && keys.has(id)) return true;
    return false;
  };
}

export async function generateStaticParams() {
  const labs = await getLabs();
  return labs
    .filter((lab) => lab.status === "Publicado")
    .map((lab) => ({ slug: lab.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lab = await getLabCached(slug);

  if (!lab || lab.status !== "Publicado") {
    return {
      title: "Laboratório não encontrado",
      robots: { index: false, follow: false },
    };
  }

  const canonical = `/laboratorios/${slug.join("/")}`;

  return {
    title: lab.title,
    description: lab.description,
    keywords: lab.tags,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "pt_PT",
      url: canonical,
      title: `${lab.title} · BitRaiz`,
      description: lab.description,
      siteName: "BitRaiz",
      modifiedTime: lab.updatedAt,
      section: lab.category,
      tags: lab.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${lab.title} · BitRaiz`,
      description: lab.description,
    },
  };
}

export default async function LabDetailPage({ params }: Props) {
  const { slug } = await params;
  const lab = await getLabCached(slug);

  if (!lab || lab.status !== "Publicado") notFound();

  const [articles, resources, allLabs] = await Promise.all([
    getWikiArticles(),
    getResources(),
    getLabs(),
  ]);

  const publishedLabs = allLabs.filter((l) => l.status === "Publicado");

  const relatedArticleRefs = lab.relatedArticles ?? [];
  const relatedResourceRefs = lab.relatedResources ?? [];
  const prerequisiteRefs = lab.prerequisites ?? [];
  const nextLabRefs = lab.nextLab ?? [];

  const matchArticle = makeMatcher(relatedArticleRefs);
  const matchResource = makeMatcher(relatedResourceRefs);
  const matchLab = makeMatcher(prerequisiteRefs);
  const matchNext = makeMatcher(nextLabRefs);

  const relatedArticles = articles.filter((a) =>
    matchArticle("id" in a ? String(a.id) : undefined, a.slug),
  );
  const relatedResources = resources.filter((r) =>
    matchResource("id" in r ? String(r.id) : undefined, r.slug),
  );
  const prerequisites = publishedLabs.filter((c) => matchLab(c.id, c.slug));
  const nextLabs = publishedLabs.filter((c) => matchNext(c.id, c.slug));

  const href = `/laboratorios/${slug.join("/")}`;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: lab.title,
    description: lab.description,
    learningResourceType: "Laboratory",
    educationalLevel: lab.difficulty,
    inLanguage: "pt-PT",
    timeRequired: `PT${lab.estimatedTime}M`,
    dateModified: lab.updatedAt,
    teaches: lab.tags.join(", "),
    url: href,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      {
        "@type": "ListItem",
        position: 2,
        name: "Laboratórios",
        item: "/laboratorios",
      },
      { "@type": "ListItem", position: 3, name: lab.title, item: href },
    ],
  };

  return (
    <div className={`container ${styles.detail}`}>
      <VisitTracker kind="laboratorio" slug={lab.slug.join("/")} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <nav aria-label="Navegação estrutural" className="breadcrumb">
        <ol>
          <li>
            <Link href="/">Início</Link>
          </li>
          <li>
            <Link href="/laboratorios">Laboratórios</Link>
          </li>
          <li aria-current="page">{lab.title}</li>
        </ol>
      </nav>

      <article>
        <header className={styles.hero}>
          <div>
            <p className="eyebrow">Lab Zero · {lab.category}</p>
            <h1>{lab.title}</h1>
            <p className="lead">{lab.description}</p>

            <EditorialStatus
              author={lab.author}
              reviewer={lab.reviewer}
              reviewedAt={lab.reviewedAt}
            />

            <FavouriteButton
              kind="laboratorio"
              slug={lab.slug.join("/")}
              title={lab.title}
            />

            <Link
              href={`/forum/novo?category=labs-wiki&title=${encodeURIComponent(`Discussão: ${lab.title}`)}`}
              className={styles.btnPrimary}
            >
              Discutir no Fórum
            </Link>
          </div>

          <section aria-labelledby="lab-facts-title">
            <h2 id="lab-facts-title" className="sr-only">
              Detalhes do laboratório
            </h2>
            <dl className={styles.facts}>
              <div>
                <dt>Dificuldade</dt>
                <dd>{lab.difficulty}</dd>
              </div>
              <div>
                <dt>Duração</dt>
                <dd>{lab.estimatedTime} minutos</dd>
              </div>
              <div>
                <dt>Estado</dt>
                <dd>{lab.status}</dd>
              </div>
              <div>
                <dt>Atualizado</dt>
                <dd>
                  <time dateTime={lab.updatedAt}>
                    {formatDateLong(lab.updatedAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Autor</dt>
                <dd>{lab.author}</dd>
              </div>
              {lab.reviewer && (
                <div>
                  <dt>Revisor</dt>
                  <dd>{lab.reviewer}</dd>
                </div>
              )}
              {lab.reviewedAt && (
                <div>
                  <dt>Revisto em</dt>
                  <dd>
                    <time dateTime={lab.reviewedAt}>
                      {formatDateLong(lab.reviewedAt)}
                    </time>
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </header>

        {prerequisites.length > 0 && (
          <section
            className={styles.prerequisites}
            aria-labelledby="prerequisites-title"
          >
            <div>
              <p className="eyebrow">Antes de começar</p>
              <h2 id="prerequisites-title">Pré-requisitos</h2>
            </div>
            <ul>
              {prerequisites.map((item) => (
                <li key={item.id}>
                  <Link href={`/laboratorios/${item.slug.join("/")}`}>
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className={styles.content}>
          <MarkdownContent source={lab.content} />
        </div>

        <LabProgress slug={lab.slug.join("/")} />

        {(relatedArticles.length > 0 || relatedResources.length > 0) && (
          <section className={styles.related} aria-labelledby="related-title">
            <div className={styles.relatedHeading}>
              <p className="eyebrow">Continuar a aprender</p>
              <h2 id="related-title">Conteúdo relacionado</h2>
            </div>
            <div className={styles.relatedGrid}>
              {relatedArticles.map((article) => (
                <Link
                  className={styles.articleRelation}
                  href={`/wiki/${article.slug.join("/")}`}
                  key={article.slug.join("/")}
                >
                  <small>Wiki</small>
                  <strong>{article.title}</strong>
                  <span>{article.description}</span>
                </Link>
              ))}
              {relatedResources.map((resource) => (
                <Link
                  className={styles.resourceRelation}
                  href={`/recursos/${resource.slug.join("/")}`}
                  key={resource.slug.join("/")}
                >
                  <small>Recurso</small>
                  <strong>{resource.title}</strong>
                  <span>{resource.description}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <footer className={styles.footer}>
          <Link
            href={`/forum/novo?category=labs-wiki&title=${encodeURIComponent(`Discussão: ${lab.title}`)}`}
            className={styles.btnPrimary}
          >
            Discutir este laboratório
          </Link>

          <Link href="/laboratorios" className={styles.backLink}>
            ← Voltar aos Laboratórios
          </Link>

          {nextLabs.length > 0 && (
            <div className={styles.nextLabsGroup}>
              {nextLabs.map((next) => (
                <Link
                  key={next.id}
                  className={styles.nextLab}
                  href={`/laboratorios/${next.slug.join("/")}`}
                >
                  <span className={styles.nextLabel}>Próximo laboratório</span>
                  <strong>{next.title}</strong>
                  <span className={styles.nextArrow} aria-hidden="true">
                    →
                  </span>
                </Link>
              ))}
            </div>
          )}
        </footer>
      </article>
    </div>
  );
}
