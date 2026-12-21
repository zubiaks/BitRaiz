/** Página de entrada dos Blogs — editorial, opinião e notas da comunidade. */
import type { Metadata } from "next";
import { BlogsIllustration } from "@/components/Illustrations";
import AreaHeader from "@/components/layout/AreaHeader";
import { getBlogs } from "@/lib/blogs";
import styles from "./BlogsPage.module.css";

export const revalidate = 3600;

const DESCRIPTION =
  "Opinião, notas de lançamento e reflexões sobre informática, escritas pela comunidade BitRaiz em português europeu.";

export const metadata: Metadata = {
  title: "Blogs · BitRaiz",
  description: DESCRIPTION,
  alternates: { canonical: "/blogs" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/blogs",
    title: "Blogs · BitRaiz",
    description: DESCRIPTION,
    images: [
      {
        url: "/og/blogs.svg",
        width: 1200,
        height: 630,
        alt: "Blogs · BitRaiz",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blogs · BitRaiz",
    description: DESCRIPTION,
    images: ["/og/blogs.svg"],
  },
};

export default async function BlogsPage() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Blogs", item: "/blogs" },
    ],
  };

  const blogs = await getBlogs();
  const publishedBlogs = blogs.filter((b) => b.status === "published");

  return (
    <div className={`container ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <AreaHeader
        area="blogs"
        title="Opinião e notas da comunidade"
        description={
          "Artigos curtos, notas de lançamento e reflexões sobre informática, escritas por quem constrói a plataforma. Sem fluff, em português europeu."
        }
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Blogs", href: "/blogs" },
        ]}
      />

      <div className={`${styles.heroWrapper} animateIn delay-1`}>
        <div className={styles.heroCopy}>
          <p className="eyebrow">Editorial — Blogs</p>
          <h1 className={styles.heroTitle}>
            O que andamos a pensar e a aprender.
          </h1>
          <p className="lead">
            Notas curtas, opiniões e reflexões sobre tecnologia, processos e o
            dia a dia de desenvolver software. Escrito pela comunidade, para a
            comunidade.
          </p>
        </div>
        <div className={styles.heroIllustration}>
          <BlogsIllustration size={360} />
        </div>
      </div>

      {publishedBlogs.length > 0 ? (
        <section aria-label="Publicações recentes">
          <ul className={styles.posts}>
            {publishedBlogs.map((blog) => {
              const slug = blog.slug.join("/");
              const readingMinutes = blog.readingTimeMinutes || 1;
              return (
                <li key={slug} className={styles.post}>
                  <div className={styles.postMeta}>
                    <span className={styles.category}>{blog.category}</span>
                    <time>{blog.publishedAt}</time>
                  </div>
                  <h2>
                    <a href={`/blogs/${slug}`}>{blog.title}</a>
                  </h2>
                  <p className={styles.excerpt}>{blog.description}</p>
                  <div className={styles.postFooter}>
                    <span>Leitura de {readingMinutes} min</span>
                    <a href={`/blogs/${slug}`}>Ler artigo →</a>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <p className={styles.emptyState}>
        <strong>Ainda não há publicações nos blogs.</strong>
        <br />
        As primeiras notas da comunidade aparecem aqui assim que forem
        publicadas. Queres escrever uma? Visita a página de
        <a href="/contribuir">Contribuir</a>.
      </p>
    </div>
  );
}
