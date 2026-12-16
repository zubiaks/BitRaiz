import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { formatDateLong } from "@/lib/date";
import MarkdownContent from "@/components/wiki/MarkdownContent";
import FavouriteButton from "@/components/personal/FavouriteButton";
import VisitTracker from "@/components/personal/VisitTracker";
import EditorialStatus from "@/components/legal/EditorialStatus";
import { getProject, getProjects } from "@/lib/projects";
import styles from "./ProjectDetail.module.css";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string[] }>;
};

// Deduplica entre `generateMetadata` e o render da página.
const getProjectCached = cache(getProject);

/**
 * Só deixa entrar URLs http/https num `<a href>`. `javascript:` e `data:`
 * executariam ao clique e o React não sanitiza `href`.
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

function statusSlug(status: string): string {
  return status
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
}

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectCached(slug);

  if (!project) {
    return {
      title: "Projeto não encontrado",
      robots: { index: false, follow: false },
    };
  }

  if (project.status !== "Concluído") {
    return {
      title: `${project.title} · BitRaiz`,
      description: project.description,
      robots: { index: false, follow: false },
    };
  }

  const canonical = `/projetos/${slug.join("/")}`;

  return {
    title: project.title,
    description: project.description,
    keywords: project.tags,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "pt_PT",
      url: canonical,
      title: `${project.title} · BitRaiz`,
      description: project.description,
      siteName: "BitRaiz",
      modifiedTime: project.updatedAt,
      section: project.category,
      tags: project.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} · BitRaiz`,
      description: project.description,
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectCached(slug);
  if (!project) notFound();

  const href = `/projetos/${slug.join("/")}`;
  const hasRepository = isValidHttpUrl(project.repository);
  const hasWebsite = isValidHttpUrl(project.website);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Projetos", item: "/projetos" },
      { "@type": "ListItem", position: 3, name: project.title, item: href },
    ],
  };

  const projectJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: project.title,
    description: project.description,
    inLanguage: "pt-PT",
    datePublished: project.publishedAt,
    dateModified: project.updatedAt,
    ...(project.stack.length > 0 && {
      programmingLanguage: project.stack.join(", "),
    }),
    ...(hasRepository && { codeRepository: project.repository }),
    ...(hasWebsite && { url: project.website }),
    ...(project.license && { license: project.license }),
  };

  return (
    <div className={`container ${styles.detail}`}>
      <VisitTracker kind="projeto" slug={project.slug.join("/")} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }}
      />

      <nav aria-label="Navegação estrutural" className="breadcrumb">
        <ol>
          <li>
            <Link href="/">Início</Link>
          </li>
          <li>
            <Link href="/projetos">Projetos</Link>
          </li>
          <li aria-current="page">{project.title}</li>
        </ol>
      </nav>

      <article>
        <header>
          <div className={styles.topline}>
            <p className="eyebrow">{project.category}</p>
            <p
              className={styles.status}
              data-status={statusSlug(project.status)}
            >
              {project.status}
            </p>
          </div>

          <h1>{project.title}</h1>
          <p className="lead">{project.description}</p>

          <EditorialStatus
            author={project.author}
            reviewer={project.reviewer}
            reviewedAt={project.reviewedAt}
          />

          <FavouriteButton
            kind="projeto"
            slug={project.slug.join("/")}
            title={project.title}
          />

          <section aria-labelledby="project-facts-title">
            <h2 id="project-facts-title" className="sr-only">
              Detalhes do projeto
            </h2>
            <dl className={styles.details}>
              {project.stack.length > 0 && (
                <div>
                  <dt>Tecnologias</dt>
                  <dd>
                    <ul className={styles.stack}>
                      {project.stack.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              {project.license && (
                <div>
                  <dt>Licença</dt>
                  <dd>{project.license}</dd>
                </div>
              )}
              <div>
                <dt>Última atualização</dt>
                <dd>
                  <time dateTime={project.updatedAt}>
                    {formatDateLong(project.updatedAt)}
                  </time>
                </dd>
              </div>
            </dl>
          </section>

          {(hasRepository || hasWebsite) && (
            <div className={styles.actions}>
              {hasWebsite && (
                <a
                  className={styles.primary}
                  href={project.website}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver em produção <span aria-hidden="true">↗</span>
                  <span className="sr-only">(abre numa nova janela)</span>
                </a>
              )}
              {hasRepository && (
                <a
                  className={styles.secondary}
                  href={project.repository}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Repositório <span aria-hidden="true">↗</span>
                  <span className="sr-only">(abre numa nova janela)</span>
                </a>
              )}
            </div>
          )}
        </header>

        <MarkdownContent source={project.content} />

        <footer className={styles.footer}>
          <p>
            O estado e as limitações descritas são os do momento da última
            atualização.
          </p>
          <Link href="/projetos" className={styles.backLink}>
            ← Voltar aos Projetos
          </Link>
        </footer>
      </article>
    </div>
  );
}
