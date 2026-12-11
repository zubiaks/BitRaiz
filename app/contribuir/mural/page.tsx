import { formatDateLong } from "@/lib/date";
import type { Metadata } from "next";
import Link from "next/link";
import {
  getAcceptedContributions,
  getContributionStats,
} from "@/lib/community";
import { typeLabel } from "@/lib/contributions";
import styles from "./MuralPage.module.css";

export const revalidate = 600;

const DESCRIPTION =
  "Contribuições aceites na BitRaiz: correções, sugestões e propostas " +
  "de artigos, com o nome de quem as enviou.";

export const metadata: Metadata = {
  title: "Comunidade — Mural",
  description: DESCRIPTION,
  alternates: { canonical: "/contribuir/mural" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/contribuir/mural",
    title: "Comunidade — Mural · BitRaiz",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Comunidade — Mural · BitRaiz",
    description: DESCRIPTION,
  },
};

export default async function Page() {
  const [accepted, stats] = await Promise.all([
    getAcceptedContributions(),
    getContributionStats(),
  ]);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: "/" },
      {
        "@type": "ListItem",
        position: 2,
        name: "Contribuir",
        item: "/contribuir",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Mural",
        item: "/contribuir/mural",
      },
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
            <li>
              <Link href="/contribuir">Contribuir</Link>
            </li>
            <li aria-current="page">Mural</li>
          </ol>
        </nav>

        <p className="eyebrow">Comunidade — Mural</p>
        <h1>Quem melhorou esta plataforma</h1>
        <p className="lead">
          Só aparece aqui o que foi revisto e aceite. O que não é aceite fica
          privado — não há lista pública de rejeições.
        </p>
      </header>

      <section className={styles.pending} aria-labelledby="pending-title">
        <div>
          <p className={styles.pendingCount}>
            <strong>{stats.pending}</strong>
            {stats.pending === 1
              ? " pedido aguarda revisão"
              : " pedidos aguardam revisão"}
          </p>
          <h2 id="pending-title">Fila pública de revisão</h2>
        </div>
        {stats.pending > 0 ? (
          <ul aria-label="Pedidos pendentes por tipo">
            {stats.pendingByType
              .filter((item) => item.count > 0)
              .map((item) => (
                <li key={item.type}>
                  <strong>{item.count}</strong> {item.label.toLowerCase()}
                </li>
              ))}
          </ul>
        ) : (
          <p>Nenhum pedido aguarda revisão neste momento.</p>
        )}
      </section>

      {accepted.length === 0 ? (
        <section className={styles.empty}>
          <h2>Ainda não há contribuições aceites</h2>
          <p>
            O mural enche-se com as primeiras correções. Se encontraste um erro
            ou sabes explicar melhor um tema, este é o momento mais útil para o
            fazer: as primeiras contribuições definem o tom.
          </p>
          <Link href="/contribuir" className={styles.cta}>
            Contribuir <span aria-hidden="true">→</span>
          </Link>
        </section>
      ) : (
        <>
          <ul className={styles.filters} aria-label="Distribuição por tipo">
            {stats.byType
              .filter((item) => item.count > 0)
              .map((item) => (
                <li key={item.type}>
                  <strong>{item.count}</strong> {item.label.toLowerCase()}
                </li>
              ))}
          </ul>

          <ol className={styles.list}>
            {accepted.map((entry) => (
              <li key={entry.id} className={styles.item}>
                <article>
                  <p className={styles.type}>{typeLabel(entry.type)}</p>
                  <h2>{entry.title}</h2>
                  <p className={styles.body}>{entry.body}</p>
                  <footer className={styles.meta}>
                    <span>{entry.author}</span>
                    <time dateTime={entry.createdAt}>
                      {formatDateLong(entry.createdAt)}
                    </time>
                    {entry.target && (
                      <span className={styles.target}>{entry.target}</span>
                    )}
                  </footer>
                </article>
              </li>
            ))}
          </ol>

          <p className={styles.footer}>
            <Link href="/contribuir">Enviar uma contribuição</Link>
          </p>
        </>
      )}
    </div>
  );
}
