import type { Metadata } from "next";
import Link from "next/link";
import ContributionForm from "@/components/community/ContributionForm";
import { getContributionStats } from "@/lib/community";
import styles from "./ContribuirPage.module.css";

export const revalidate = 600;

const DESCRIPTION =
  "Contribui com uma correção, uma sugestão ou um artigo. Sem contas: " +
  "escreves, é revisto, e o que é aceite aparece no mural com o teu nome.";

export const metadata: Metadata = {
  title: "Comunidade — Contribuir",
  description: DESCRIPTION,
  alternates: { canonical: "/contribuir" },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    url: "/contribuir",
    title: "Comunidade — Contribuir · BitRaiz",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Comunidade — Contribuir · BitRaiz",
    description: DESCRIPTION,
  },
};

const STEPS = [
  {
    title: "Escreves",
    text: "Escolhes o tipo, descreves o problema e, se quiseres, deixas o nome e um e-mail para resposta.",
  },
  {
    title: "É revisto",
    text: "Cada contribuição é lida antes de publicar. Nada aparece no mural automaticamente.",
  },
  {
    title: "Aparece com o teu nome",
    text: "Se for aceite, entra no mural e no artigo ou laboratório que corrige. O e-mail nunca é publicado.",
  },
];

export default async function Page() {
  const stats = await getContributionStats();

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
            <li aria-current="page">Contribuir</li>
          </ol>
        </nav>

        <p className="eyebrow">Comunidade — Contribuir</p>
        <h1>A plataforma melhora quando alguém discorda</h1>
        <p className="lead">
          Encontraste um erro, sabes explicar melhor, falta um tema? Escreve.
          Não há contas nem registo: só texto, revisão e crédito a quem
          contribuiu.
        </p>

        <ul className={styles.stats} aria-label="Estado das contribuições">
          <li>
            <strong>{stats.accepted}</strong>
            <span>{stats.accepted === 1 ? "aceite" : "aceites"}</span>
          </li>
          <li>
            <strong>{stats.total}</strong>
            <span>{stats.total === 1 ? "recebida" : "recebidas"}</span>
          </li>
          <li>
            <Link href="/contribuir/mural">
              Ver mural <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li>
            <a href="#formulario" className={styles.jumpLink}>
              Ir para o formulário <span aria-hidden="true">↓</span>
            </a>
          </li>
        </ul>
      </header>

      <section aria-labelledby="como-funciona" className={styles.steps}>
        <h2 id="como-funciona" className={styles.sectionTitle}>
          Como funciona
        </h2>
        <ol className={styles.stepList}>
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="formulario"
        aria-labelledby="form-title"
        className={styles.formSection}
      >
        <h2 id="form-title" className={styles.sectionTitle}>
          Enviar uma contribuição
        </h2>
        <ContributionForm />
      </section>

      <section aria-labelledby="regras-title" className={styles.rules}>
        <h2 id="regras-title" className={styles.sectionTitle}>
          Antes de enviar
        </h2>
        <ul>
          <li>
            <strong>Remove dados pessoais.</strong> Nomes de terceiros, IPs
            reais, endereços e chaves de API não devem ir no texto.
          </li>
          <li>
            <strong>Descreve o que esperavas.</strong> «Não funciona» não dá
            para corrigir; «devolve X, esperava Y» dá.
          </li>
          <li>
            <strong>Indica a fonte</strong> quando corriges um facto técnico.
            Uma correção com fonte é aceite; uma opinião com convicção, não.
          </li>
          <li>
            <strong>Não envies conteúdo de terceiros como teu.</strong> Se
            citares, diz de quem é — o{" "}
            <Link href="/codigo-de-conduta">Código de Conduta</Link> aplica-se.
          </li>
        </ul>
      </section>
    </div>
  );
}
