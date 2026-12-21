import type { Metadata } from "next";
import Link from "next/link";
import { getProjects } from "@/lib/projects";
import { ProjectsIllustration } from "@/components/Illustrations";
import AreaHeader from "@/components/layout/AreaHeader";
import styles from "./ProjetosPage.module.css";

// ISR — o catálogo muda quando um projeto muda, não minuto a minuto.
export const revalidate = 3600;

const DESCRIPTION =
  "Projetos com contexto e autoria: o problema que resolvem, as decisões " +
  "técnicas, o estado atual e o que ainda falta.";

export const metadata: Metadata = {
  title: "Oficina — Projetos",
  description: DESCRIPTION,
  alternates: { canonical: "/projetos" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/projetos",
    title: "Oficina — Projetos · BitRaiz",
    description: DESCRIPTION,
    images: [
      {
        url: "/og/projects.svg",
        width: 1200,
        height: 630,
        alt: "Oficina — Projetos · BitRaiz",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Oficina — Projetos · BitRaiz",
    description: DESCRIPTION,
    images: ["/og/projects.svg"],
  },
};

const STATUS_ORDER: Record<string, number> = {
  "Em desenvolvimento": 0,
  Concluído: 1,
  "Em pausa": 2,
  Arquivado: 3,
};

function statusSlug(status: string): string {
  return status
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
}

export default async function Page() {
  const allProjects = await getProjects();

  // Destaque primeiro, depois por estado, depois alfabético.
  const sortedProjects = [...allProjects].sort((a, b) => {
    if (Boolean(b.featured) !== Boolean(a.featured)) {
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    }
    const byStatus =
      (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
    if (byStatus !== 0) return byStatus;
    return a.title.localeCompare(b.title, "pt-PT");
  });

  const categoryCount = new Set(allProjects.map((p) => p.category)).size;
  const activeCount = allProjects.filter(
    (p) => p.status === "Em desenvolvimento" || p.status === "Concluído",
  ).length;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Projetos", item: "/projetos" },
    ],
  };

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Projetos · BitRaiz",
    description: DESCRIPTION,
    inLanguage: "pt-PT",
    ...(allProjects.length > 0 && {
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: allProjects.length,
        itemListElement: sortedProjects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: project.title,
          url: `/projetos/${project.slug.join("/")}`,
        })),
      },
    }),
  };

  return (
    <div className={`container ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />

      <AreaHeader
        area="projects"
        title="O que foi construído, e o que se aprendeu"
        description={
          allProjects.length > 0
            ? `${allProjects.length} projeto${allProjects.length === 1 ? "" : "s"} em ${categoryCount} categoria${categoryCount === 1 ? "" : "s"}, ${activeCount} ativo${activeCount !== 1 ? "s" : ""}. Projetos com contexto: o problema que resolvem, as decisões técnicas, o estado real e o que ainda falta.`
            : DESCRIPTION
        }
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Projetos", href: "/projetos" },
        ]}
      />

      <div className={`${styles.heroWrapper} animateIn delay-1`}>
        <div className={styles.heroCopy}>
          <p className="eyebrow">Oficina — Projetos</p>
          <h1 className={styles.heroTitle}>
            O que foi construído, e o que se aprendeu.
          </h1>
          <p className="lead">
            Cada projeto entra aqui com o problema que resolve, as decisões
            técnicas tomadas, o estado real e o que ainda falta fazer.
          </p>
        </div>
        <div className={styles.heroIllustration}>
          <ProjectsIllustration size={320} />
        </div>
      </div>

      {allProjects.length === 0 ? (
        <p className={styles.emptyState}>
          A oficina ainda não tem projetos publicados. Cada um entra aqui com o
          problema, as decisões técnicas e o estado real.
        </p>
      ) : (
        <ul className={styles.list}>
          {sortedProjects.map((project) => {
            const href = `/projetos/${project.slug.join("/")}`;
            return (
              <li key={project.id} className={styles.card}>
                <article>
                  <div className={styles.cardTop}>
                    <p className={styles.category}>{project.category}</p>
                    <p
                      className={styles.status}
                      data-status={statusSlug(project.status)}
                    >
                      {project.status}
                    </p>
                  </div>

                  <h2>
                    <Link href={href}>{project.title}</Link>
                  </h2>

                  <p className={styles.description}>{project.description}</p>

                  {project.stack.length > 0 && (
                    <ul className={styles.stack} aria-label="Tecnologias">
                      {project.stack.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}

                  <p className={styles.more}>
                    <Link href={href}>
                      Ver projeto <span aria-hidden="true">→</span>
                    </Link>
                  </p>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
