import type { Metadata } from "next";
import ResourceSearch, {
  type SearchableResource,
} from "@/components/resources/ResourceSearch";
import { getResources } from "@/lib/resources";
import { ResourcesIllustration } from "@/components/Illustrations";
import AreaHeader from "@/components/layout/AreaHeader";
import styles from "./ResourcesPage.module.css";

// ISR — o catálogo não muda minuto a minuto, uma atualização horária chega.
export const revalidate = 3600;

const DESCRIPTION =
  "Catálogo verificado de ferramentas, software, sistemas e serviços.";

export const metadata: Metadata = {
  title: "Arquivo — Recursos",
  description: DESCRIPTION,
  alternates: { canonical: "/recursos" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/recursos",
    title: "Arquivo — Recursos · BitRaiz",
    description: DESCRIPTION,
    images: [
      {
        url: "/og/resources.svg",
        width: 1200,
        height: 630,
        alt: "Arquivo — Recursos · BitRaiz",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Arquivo — Recursos · BitRaiz",
    description: DESCRIPTION,
    images: ["/og/resources.svg"],
  },
};

export default async function Page() {
  const allResources = await getResources();

  // Destaque primeiro, depois ordem alfabética em pt-PT.
  const sortedResources = [...allResources].sort((a, b) => {
    if (Boolean(b.featured) !== Boolean(a.featured)) {
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    }
    return a.title.localeCompare(b.title, "pt-PT");
  });

  const searchable: SearchableResource[] = sortedResources.map((i) => ({
    title: i.title,
    description: i.description,
    category: i.category,
    license: i.license,
    platforms: i.platforms,
    difficulty: i.difficulty,
    tags: i.tags,
    featured: i.featured,
    updatedAt: i.updatedAt,
    href: `/recursos/${i.slug.join("/")}`,
  }));

  const categoryCount = new Set(allResources.map((r) => r.category)).size;
  const licenseCount = new Set(allResources.map((r) => r.license)).size;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Recursos", item: "/recursos" },
    ],
  };

  return (
    <div className={`container ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <AreaHeader
        area="resources"
        title="Ferramentas para aprender e trabalhar"
        description={
          allResources.length > 0
            ? `${allResources.length} recursos em ${categoryCount} categoria${categoryCount === 1 ? "" : "s"} com ${licenseCount} tipo${licenseCount === 1 ? "" : "s"} de licença. Software, sistemas e serviços com ligações oficiais, licenças e recomendações de utilização segura.`
            : DESCRIPTION
        }
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Recursos", href: "/recursos" },
        ]}
      />

      <div className={`${styles.heroWrapper} animateIn delay-1`}>
        <div className={styles.heroCopy}>
          <p className="eyebrow">Arquivo — Recursos</p>
          <h1 className={styles.heroTitle}>O que usar, e porquê usá-lo.</h1>
          <p className="lead">
            Cada ficha traz licença, limitações, plataformas suportadas e uma
            recomendação de utilização segura. Só recursos verificados.
          </p>
        </div>
        <div className={styles.heroIllustration}>
          <ResourcesIllustration size={320} />
        </div>
      </div>

      {allResources.length === 0 ? (
        <p className={styles.emptyState}>
          O arquivo ainda não tem recursos publicados. Cada ficha traz licença,
          limitações e alternativas.
        </p>
      ) : (
        <ResourceSearch resources={searchable} />
      )}
    </div>
  );
}
