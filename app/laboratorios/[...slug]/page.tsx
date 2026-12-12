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

type Props = {
  params: Promise<{ slug: string[] }>;
};

// ··· Dedupe between generateMetadata and the page render.
const getLabCached = cache(getLab);

/**
 * Matches a reference string from the lab content against a candidate.
 *
 * Accepted forms:
 *   - full id (e.g. "lab-abc123")
 *   - full slug ("linux/lab-001-vm")
 *   - trailing slug segment ("lab-001-vm")
 *   - "clean" id with the "lab-" / "article-" / "resource-" prefix stripped
 *
 * Exact matches only. The previous `endsWith` branch caused "lab-1" to
 * falsely match "lab-11", "lab-21", etc.
 */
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

  // ··· Filter to published BEFORE matching — otherwise a prerequisite
  // or nextLab reference to an unpublished lab produces a dead link.
  const publishedLabs = allLabs.filter((l) => l.status === "Publicado");

  // ··· Defensive: tolerate missing arrays in older content JSON.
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

      {/* ··· Site navigation — outside <article>, proper <ol>. */}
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
          </div>

          {/* ··· <dl> has no landmark role, so aria-label was ignored.
              Wrap in <section> with an sr-only label instead. */}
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
                  <dt>Revisado em</dt>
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
          // ··· <section> rather than <aside> — prerequisites are required,
          // not peripheral. Screen-reader users can now find them via the
          // document outline instead of being told to skip them.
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
          <Link href="/laboratorios">← Voltar aos Laboratórios</Link>
          {nextLabs[0] && (
            <Link
              className={styles.nextLab}
              href={`/laboratorios/${nextLabs[0].slug.join("/")}`}
            >
              <span>Próximo laboratório</span>
              <strong>{nextLabs[0].title}</strong>
              <i aria-hidden="true">→</i>
            </Link>
          )}
        </footer>
      </article>
    </div>
  );
}
