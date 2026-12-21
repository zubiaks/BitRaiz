/**
 * BitRaiz — Detalhe de um artigo do blog (/blogs/[slug]).
 *
 * Responsabilidade:
 * - Carregar o artigo editorial por slug;
 * - Renderizar em coluna única (estilo editorial);
 * - Mostrar autor, série, nível de leitura, etiquetas e tempo de leitura.
 */

import { formatDateLong } from "@/lib/date";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import MarkdownContent from "@/components/wiki/MarkdownContent";
import EditorialStatus from "@/components/legal/EditorialStatus";
import { getBlog, getBlogs } from "@/lib/blogs";
import styles from "./BlogArticle.module.css";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string[] }>;
};

const getBlogCached = cache(getBlog);

export async function generateStaticParams() {
  const blogs = await getBlogs();
  return blogs
    .filter((b) => b.status === "published")
    .map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogCached(slug);

  if (!blog) {
    return {
      title: "Artigo não encontrado",
      robots: { index: false, follow: false },
    };
  }

  const canonical = `/blogs/${slug.join("/")}`;

  return {
    title: blog.title,
    description: blog.description,
    keywords: blog.tags,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "pt_PT",
      url: canonical,
      title: `${blog.title} · BitRaiz`,
      description: blog.description,
      siteName: "BitRaiz",
      modifiedTime: blog.updatedAt,
      section: blog.kind,
      tags: blog.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${blog.title} · BitRaiz`,
      description: blog.description,
    },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [blog, allBlogs] = await Promise.all([getBlogCached(slug), getBlogs()]);
  if (!blog) notFound();

  const currentSlug = blog.slug.join("/");
  const href = `/blogs/${slug.join("/")}`;
  const published = blog.status === "published";
  const readingMinutes = blog.readingTimeMinutes || 1;

  const tagSet = new Set(blog.tags);
  const relatedBlogs = allBlogs
    .filter(
      (candidate) =>
        candidate.status === "published" &&
        candidate.slug.join("/") !== currentSlug,
    )
    .map((candidate) => {
      const sameCategory = candidate.category === blog.category ? 2 : 0;
      const sharedTags = candidate.tags.filter((t) => tagSet.has(t)).length;
      return { candidate, score: sameCategory + sharedTags };
    })
    .filter((entry) => entry.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)
    .map((entry) => entry.candidate);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.title,
    description: blog.description,
    datePublished: blog.publishedAt,
    dateModified: blog.updatedAt,
    inLanguage: "pt-PT",
    articleSection: blog.category,
    keywords: blog.tags.join(", "),
    author: { "@type": "Person", name: blog.author || "Zubiaks" },
    publisher: { "@type": "Organization", name: "BitRaiz" },
    mainEntityOfPage: { "@type": "WebPage", "@id": href },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: "Blogs", item: "/blogs" },
      { "@type": "ListItem", position: 3, name: blog.title, item: href },
    ],
  };

  const readMarkerId = `fim-do-artigo-${blog.slug.join("-")}`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className={`container ${styles.article}`}>
        <nav aria-label="Navegação estrutural" className="breadcrumb">
          <ol>
            <li>
              <Link href="/">Início</Link>
            </li>
            <li>
              <Link href="/blogs">Blogs</Link>
            </li>
            <li aria-current="page">{blog.title}</li>
          </ol>
        </nav>

        <article>
          <header>
            {published ? null : (
              <p className={styles.statusDraft}>
                <strong>Estado editorial:</strong> {blog.status}
              </p>
            )}
            <p className="eyebrow">
              {blog.seriesSlug ? `${blog.seriesSlug} · ` : ""}Blog editorial
            </p>
            <h1>{blog.title}</h1>
            {blog.subtitle && <p className="lead">{blog.subtitle}</p>}

            <EditorialStatus author={blog.author} reviewer="" reviewedAt="" />

            <dl className={styles.details}>
              <div>
                <dt>Categoria</dt>
                <dd>{blog.category}</dd>
              </div>
              {blog.readingLevel && (
                <div>
                  <dt>Nível</dt>
                  <dd>{blog.readingLevel}</dd>
                </div>
              )}
              <div>
                <dt>Leitura</dt>
                <dd>~{readingMinutes} min</dd>
              </div>
              <div>
                <dt>Publicado</dt>
                <dd>
                  <time dateTime={blog.publishedAt}>
                    {formatDateLong(blog.publishedAt)}
                  </time>
                </dd>
              </div>
              {blog.editedAt && (
                <div>
                  <dt>Editado em</dt>
                  <dd>
                    <time dateTime={blog.editedAt}>
                      {formatDateLong(blog.editedAt)}
                    </time>
                  </dd>
                </div>
              )}
              <div>
                <dt>Autor</dt>
                <dd>{blog.author}</dd>
              </div>
              <div>
                <dt>Etiquetas</dt>
                <dd>
                  <ul className={styles.tags}>
                    {blog.tags.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>
          </header>

          <MarkdownContent source={blog.body} />

          <div id={readMarkerId} aria-hidden="true" />

          {relatedBlogs.length > 0 && (
            <section
              className={styles.related}
              aria-labelledby="blog-related-title"
            >
              <h2 id="blog-related-title">Continuar a explorar</h2>
              <div className={styles.relatedGrid}>
                {relatedBlogs.map((item) => (
                  <Link
                    key={item.slug.join("/")}
                    href={`/blogs/${item.slug.join("/")}`}
                    className={styles.relatedCard}
                  >
                    <small>{item.category}</small>
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <footer className={styles.footer}>
            <Link href="/blogs" className={styles.backLink}>
              ← Voltar aos Blogs
            </Link>
          </footer>
        </article>
      </div>
    </>
  );
}
