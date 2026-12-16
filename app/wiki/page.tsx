/** Página de entrada da Wiki pública. */
import type { Metadata } from "next";
import Link from "next/link";
import WikiSearch, {
  type WikiSearchArticle,
} from "@/components/wiki/WikiSearch";
import { getWikiArticles } from "@/lib/wiki";
import styles from "./WikiPage.module.css";

// ISR — a lista pública é atualizada a cada hora.
export const revalidate = 3600;

const DESCRIPTION =
  "Pesquisa e explora a base pública de conhecimento informático da BitRaiz.";

export const metadata: Metadata = {
  title: "Núcleo — Wiki pública",
  description: DESCRIPTION,
  alternates: { canonical: "/wiki" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/wiki",
    title: "Núcleo — Wiki pública · BitRaiz",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Núcleo — Wiki pública · BitRaiz",
    description: DESCRIPTION,
  },
};

export default async function WikiPage() {
  const articles = await getWikiArticles();

  const searchable: WikiSearchArticle[] = articles.map((a) => ({
    title: a.title,
    description: a.description,
    category: a.category,
    difficulty: a.difficulty,
    tags: a.tags,
    updatedAt: a.updatedAt,
    href: `/wiki/${a.slug.join("/")}`,
  }));

  const categoryCount = new Set(articles.map((a) => a.category)).size;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Wiki", item: "/wiki" },
    ],
  };

  return (
    <div className={`container ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <header className={styles.hero}>
        <nav aria-label="Caminho" className="breadcrumb">
          <ol>
            <li>
              <Link href="/">Início</Link>
            </li>
            <li aria-current="page">Wiki</li>
          </ol>
        </nav>

        <p className="eyebrow">Núcleo — Wiki pública</p>
        <h1>Aprender informática por camadas</h1>
        <p className="lead">
          Pesquisa guias claros e organizados por áreas, escritos para técnicos
          e não técnicos.
        </p>

        {articles.length > 0 && (
          <ul className={styles.stats} aria-label="Estado da wiki">
            <li>
              <strong>{articles.length}</strong>
              <span>{articles.length === 1 ? "artigo" : "artigos"}</span>
            </li>
            <li>
              <strong>{categoryCount}</strong>
              <span>{categoryCount === 1 ? "área" : "áreas"}</span>
            </li>
          </ul>
        )}
      </header>

      {articles.length === 0 ? (
        <p className={styles.emptyState}>
          A wiki ainda não tem artigos publicados.
        </p>
      ) : (
        <WikiSearch articles={searchable} />
      )}
    </div>
  );
}
