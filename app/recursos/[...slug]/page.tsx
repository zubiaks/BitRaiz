import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import MarkdownContent from "@/components/wiki/MarkdownContent";
import FavouriteButton from "@/components/personal/FavouriteButton";
import VisitTracker from "@/components/personal/VisitTracker";
import EditorialStatus from "@/components/legal/EditorialStatus";
import { getResource, getResources } from "@/lib/resources";
import styles from "./ResourceDetail.module.css";

type Props = {
  params: Promise<{ slug: string[] }>;
};

// ··· Dedupe between generateMetadata and page render.
const getResourceCached = cache(getResource);

/**
 * Only allow http/https URLs into an <a href>. `javascript:` and `data:`
 * URIs would execute on click and React does not sanitise href.
 */
function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function generateStaticParams() {
  const resources = await getResources();
  return resources.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const resource = await getResourceCached(slug);

  if (!resource) {
    return {
      title: "Recurso não encontrado",
      // ··· Don't let Google index the 404 slug.
      robots: { index: false, follow: false },
    };
  }

  const canonical = `/recursos/${slug.join("/")}`;

  return {
    title: resource.title,
    description: resource.description,
    keywords: resource.tags,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "pt_PT",
      url: canonical,
      title: `${resource.title} · BitRaiz`,
      description: resource.description,
      siteName: "BitRaiz",
      modifiedTime: resource.updatedAt,
      section: resource.category,
      tags: resource.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${resource.title} · BitRaiz`,
      description: resource.description,
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const resource = await getResourceCached(slug);
  if (!resource) notFound();

  const href = `/recursos/${slug.join("/")}`;
  const hasValidWebsite = isValidHttpUrl(resource.website);
  const platforms = resource.platforms ?? [];

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Recursos", item: "/recursos" },
      { "@type": "ListItem", position: 3, name: resource.title, item: href },
    ],
  };

  const resourceJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: resource.title,
    description: resource.description,
    applicationCategory: resource.category,
    inLanguage: "pt-PT",
    ...(platforms.length > 0 && { operatingSystem: platforms.join(", ") }),
    // ··· Only inject fields we can vouch for — Schema.org validators flag
    // empty / malformed values as errors.
    ...(hasValidWebsite && { url: resource.website }),
    ...(resource.license && { license: resource.license }),
  };

  return (
    <div className={`container ${styles.detail}`}>
      <VisitTracker kind="recurso" slug={resource.slug.join("/")} />
      <script
        type="application/ld+json"

        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"

        dangerouslySetInnerHTML={{ __html: JSON.stringify(resourceJsonLd) }}
      />

      {/* ··· Site navigation — outside <article>, proper <ol>. */}
      <nav aria-label="Navegação estrutural" className="breadcrumb">
        <ol>
          <li>
            <Link href="/">Início</Link>
          </li>
          <li>
            <Link href="/recursos">Recursos</Link>
          </li>
          <li aria-current="page">{resource.title}</li>
        </ol>
      </nav>

      <article>
        <header>
          <p className="eyebrow">{resource.category}</p>
          <h1>{resource.title}</h1>
          <p className="lead">{resource.description}</p>

          <EditorialStatus
            author={resource.author}
            reviewer={resource.reviewer}
            reviewedAt={resource.reviewedAt}
          />

          {/* Guardar não exige conta: o estado vive no browser e migra para
              a conta quando ela existir (docs/tecnico/VISAO-COMUNIDADE.md). */}
          <FavouriteButton
            kind="recurso"
            slug={resource.slug.join("/")}
            title={resource.title}
          />

          {/* ··· <dl> has no landmark role — wrap for the accessible name. */}
          <section aria-labelledby="resource-facts-title">
            <h2 id="resource-facts-title" className="sr-only">
              Detalhes do recurso
            </h2>
            <dl className={styles.details}>
              <div>
                <dt>Licença</dt>
                <dd>{resource.license || "—"}</dd>
              </div>
              <div>
                <dt>Plataformas</dt>
                <dd>
                  {platforms.length > 0 ? (
                    // ··· Real list so AT announces "list, 3 items"
                    // instead of "Windows comma macOS comma Linux".
                    <ul className={styles.platforms}>
                      {platforms.map((platform) => (
                        <li key={platform}>{platform}</li>
                      ))}
                    </ul>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div>
                <dt>Dificuldade</dt>
                <dd>{resource.difficulty}</dd>
              </div>
            </dl>
          </section>

          {hasValidWebsite && (
            <a
              className={styles.official}
              href={resource.website}
              target="_blank"
              // ··· `noopener` prevents the new tab from accessing window.opener
              // (older Safari didn't imply it from `_blank`); `noreferrer` also
              // suppresses the Referer header to the vendor. Both are worth having.
              rel="noopener noreferrer"
            >
              Website oficial <span aria-hidden="true">↗</span>
              {/* ··· WCAG 3.2.5 — warn that the link opens a new window. */}
              <span className="sr-only">(abre numa nova janela)</span>
            </a>
          )}
        </header>

        <MarkdownContent source={resource.content} />

        <footer className={styles.footer}>
          <p>
            Confirma sempre requisitos, termos e integridade do download no
            website oficial.
          </p>
          <Link href="/recursos">← Voltar aos Recursos</Link>
        </footer>
      </article>
    </div>
  );
}
