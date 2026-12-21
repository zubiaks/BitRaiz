/** Página de entrada da Wiki pública. */
import type { Metadata } from "next";
import WikiSearch, {
  type WikiSearchArticle,
} from "@/components/wiki/WikiSearch";
import { getWikiArticles } from "@/lib/wiki";
import { WikiIllustration } from "@/components/Illustrations";
import AreaHeader from "@/components/layout/AreaHeader";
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
    images: [
      {
        url: "/og/wiki.svg",
        width: 1200,
        height: 630,
        alt: "Núcleo — Wiki pública · BitRaiz",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Núcleo — Wiki pública · BitRaiz",
    description: DESCRIPTION,
    images: ["/og/wiki.svg"],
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

      <AreaHeader
        area="wiki"
        title="Aprender informática por camadas"
        description={
          articles.length > 0
            ? `Pesquisa ${articles.length} guias organizados por ${categoryCount} área${categoryCount === 1 ? "" : "s"}, escritos para técnicos e não técnicos.`
            : DESCRIPTION
        }
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Wiki", href: "/wiki" },
        ]}
      />

      <div className={`${styles.heroWrapper} animateIn delay-1`}>
        <div className={styles.heroCopy}>
          <p className="eyebrow">Núcleo — Wiki pública</p>
          <h1 className={styles.heroTitle}>
            O conhecimento que te falta, organizado por camadas.
          </h1>
          <p className="lead">
            Desde redes e Linux até Git e programação, cada artigo é escrito
            para ser lido, compreendido e aplicado. Sem fluff, sem jargão
            desnecessário.
          </p>
        </div>
        <div className={styles.heroIllustration}>
          <WikiIllustration size={320} />
        </div>
      </div>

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
