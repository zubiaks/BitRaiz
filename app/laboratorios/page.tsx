/**
 * BitRaiz — Página principal dos Laboratórios.
 *
 * Responsabilidade:
 * - Carregar laboratórios publicados;
 * - Disponibilizar dados seguros ao componente interativo;
 * - Apresentar o estado real do módulo.
 */

import type { Metadata } from "next";
import LabCommandSandbox from "@/components/labs/LabCommandSandbox";
import LabSearch, { type SearchableLab } from "@/components/labs/LabSearch";
import { getLabs } from "@/lib/labs";
import styles from "./page.module.css";

export const revalidate = 3600;

const DESCRIPTION =
  "Laboratórios guiados de Linux, Git e Redes com pré-requisitos, validação e segurança.";

export const metadata: Metadata = {
  title: "Laboratórios",
  description: DESCRIPTION,
  alternates: { canonical: "/laboratorios" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/laboratorios",
    title: "Laboratórios · BitRaiz",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Laboratórios · BitRaiz",
    description: DESCRIPTION,
  },
};

function formatDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0 min";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

export default async function LabsPage() {
  const allLabs = await getLabs();

  // Ordena primeiro os laboratórios em destaque e depois os mais recentes.
  const publishedLabs = allLabs
    .filter((lab) => lab.status === "Publicado")
    .sort((a, b) => {
      if (Boolean(b.featured) !== Boolean(a.featured)) {
        return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      }
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });

  const searchableLabs: SearchableLab[] = publishedLabs.map((lab) => ({
    id: lab.id,
    slug: lab.slug.join("/"),
    title: lab.title,
    description: lab.description,
    category: lab.category,
    difficulty: lab.difficulty,
    estimatedTime: lab.estimatedTime,
    status: lab.status,
    featured: lab.featured,
    tags: lab.tags,
    prerequisitesCount: lab.prerequisites.length,
    href: `/laboratorios/${lab.slug.join("/")}`,
    updatedAt: lab.updatedAt,
  }));

  const categories = new Set(publishedLabs.map((lab) => lab.category));
  const totalMinutes = publishedLabs.reduce(
    (total, lab) => total + lab.estimatedTime,
    0,
  );

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Laboratórios · BitRaiz",
    description: DESCRIPTION,
    inLanguage: "pt-PT",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: searchableLabs.length,
      itemListElement: searchableLabs.map((lab, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "LearningResource",
          name: lab.title,
          description: lab.description,
          educationalLevel: lab.difficulty,
          timeRequired: `PT${lab.estimatedTime}M`,
          url: lab.href,
          learningResourceType: "Laboratory",
        },
      })),
    },
  };

  return (
    <div className={`container ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />

      <header className={styles.hero}>
        <div>
          <p className="eyebrow">Lab Zero — Aprender fazendo</p>
          <h1>Experimenta. Valida. Evolui.</h1>
          <p className="lead">
            Atividades práticas com contexto, passos verificáveis, precauções de
            segurança e uma forma clara de confirmar o resultado.
          </p>
        </div>

        <section aria-labelledby="labs-stats-title">
          <h2 id="labs-stats-title" className="sr-only">
            Estatísticas dos laboratórios
          </h2>
          <dl className={styles.stats}>
            <div>
              <dt>Laboratórios</dt>
              <dd>{publishedLabs.length}</dd>
            </div>
            <div>
              <dt>Categorias</dt>
              <dd>{categories.size}</dd>
            </div>
            <div>
              <dt>Prática guiada</dt>
              <dd>{formatDuration(totalMinutes)}</dd>
            </div>
          </dl>
        </section>
      </header>

      <div style={{ marginBottom: "2rem" }}>
        <LabCommandSandbox />
      </div>

      {publishedLabs.length === 0 ? (
        <p className={styles.emptyState}>
          Ainda não há laboratórios publicados. Os que existem estão a ser
          validados e entram aqui quando estiverem prontos.
        </p>
      ) : (
        <LabSearch labs={searchableLabs} />
      )}
    </div>
  );
}
