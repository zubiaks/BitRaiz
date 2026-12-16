/**
 * Página de documento legal (componente partilhado).
 *
 * As quatro rotas (`/regulamento`, `/codigo-de-conduta`,
 * `/politica-de-privacidade`, `/politica-de-cookies`) renderizam o Markdown
 * de `docs/legal/` — nunca texto duplicado em JSX.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import MarkdownContent from "@/components/wiki/MarkdownContent";
import { getLegalDocument, LEGAL_DOCUMENTS } from "@/lib/legal";
import styles from "./LegalPage.module.css";

type Props = { documentKey: string };

const getDocument = cache(getLegalDocument);

export function legalMetadata(key: string): Metadata {
  const meta = LEGAL_DOCUMENTS[key];

  if (!meta) {
    return {};
  }

  return {
    title: meta.title,
    description: `${meta.title} da BitRaiz — regras, privacidade e cookies da plataforma, em português europeu.`,
    alternates: { canonical: meta.route },
    openGraph: {
      type: "article",
      locale: "pt_PT",
      url: meta.route,
      title: `${meta.title} · BitRaiz`,
      description: `${meta.title} da BitRaiz, em português europeu.`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${meta.title} · BitRaiz`,
      description: `${meta.title} da BitRaiz, em português europeu.`,
    },
  };
}

export default async function LegalPage({ documentKey }: Props) {
  const doc = await getDocument(documentKey);

  if (!doc) {
    notFound();
  }

  const { meta, content } = doc;
  const allDocs = Object.entries(LEGAL_DOCUMENTS);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      { "@type": "ListItem", position: 2, name: meta.title, item: meta.route },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className={`container ${styles.page}`}>
        <nav aria-label="Navegação estrutural" className="breadcrumb">
          <ol>
            <li>
              <Link href="/">Início</Link>
            </li>
            <li aria-current="page">{meta.title}</li>
          </ol>
        </nav>

        <nav aria-label="Documentos legais" className={styles.docNav}>
          <ul>
            {allDocs.map(([key, item]) => {
              const isCurrent = key === documentKey;
              return (
                <li key={key}>
                  <Link
                    href={item.route}
                    aria-current={isCurrent ? "page" : undefined}
                  >
                    {item.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <article className={`doc ${styles.document}`}>
          <MarkdownContent source={content} />
        </article>

        <footer className={styles.footer}>
          <Link href="/" className={styles.backLink}>
            ← Voltar ao início
          </Link>
        </footer>
      </div>
    </>
  );
}
