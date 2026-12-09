import type { Metadata } from "next";
import Link from "next/link";
import ResourceSearch, {
  type SearchableResource,
} from "@/components/resources/ResourceSearch";
import { getResources } from "@/lib/resources";
import styles from "./ResourcesPage.module.css";

// ··· ISR — the catalog doesn't change minute-to-minute, so an hourly
// refresh beats re-reading the source on every request.
export const revalidate = 3600;

// ··· Per-page OG/Twitter is required — Next.js doesn't inherit
// `openGraph` from the root layout once this page defines `metadata`.
export const metadata: Metadata = {
  title: "Arquivo — Recursos",
  description:
    "Catálogo verificado de ferramentas, software, sistemas e serviços.",
  alternates: { canonical: "/recursos" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/recursos",
    title: "Arquivo — Recursos · Camada Zero",
    description:
      "Catálogo verificado de ferramentas, software, sistemas e serviços.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Arquivo — Recursos · Camada Zero",
    description:
      "Catálogo verificado de ferramentas, software, sistemas e serviços.",
  },
};

export default async function Page() {
  const allResources = await getResources();

  // ··· Featured first, then alphabetical. Matches the "recommended"
  // ordering already used on the homepage.
  const sortedResources = [...allResources].sort((a, b) => {
    if (!!b.featured !== !!a.featured)
      return Number(b.featured) - Number(a.featured);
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

  // ··· Summary stats for a catalog page — cheap, useful, and consistent
  // with the other listing pages.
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

      <header className={styles.hero}>
        {/* ··· Site navigation, before the h1 — mirrors the other listing pages. */}
        <nav aria-label="Caminho" className={styles.breadcrumb}>
          <ol>
            <li>
              <Link href="/">Início</Link>
            </li>
            <li aria-current="page">Recursos</li>
          </ol>
        </nav>

        <p className="eyebrow">Arquivo — Recursos</p>
        <h1>Ferramentas para aprender e trabalhar</h1>
        <p className="lead">
          Software, sistemas e serviços com ligações oficiais, licenças e
          recomendações de utilização segura.
        </p>

        {allResources.length > 0 && (
          <ul className={styles.stats} aria-label="Estado do arquivo">
            <li>
              <strong>{allResources.length}</strong>
              <span>{allResources.length === 1 ? "recurso" : "recursos"}</span>
            </li>
            <li>
              <strong>{categoryCount}</strong>
              <span>{categoryCount === 1 ? "categoria" : "categorias"}</span>
            </li>
            <li>
              <strong>{licenseCount}</strong>
              <span>{licenseCount === 1 ? "licença" : "licenças"}</span>
            </li>
          </ul>
        )}
      </header>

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
