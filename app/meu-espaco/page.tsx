import type { Metadata } from "next";
import Link from "next/link";
import StudyChecklist from "@/components/personal/StudyChecklist";
import MeuEspacoClient from "./MeuEspacoClient";
import styles from "./MeuEspaco.module.css";

const DESCRIPTION =
  "Os teus favoritos, o que já viste e as tuas preferências — guardados no " +
  "teu browser, sem conta e sem registo.";

export const metadata: Metadata = {
  title: "O meu espaço",
  description: DESCRIPTION,
  alternates: { canonical: "/meu-espaco" },
  // Página pessoal: nada aqui interessa a um motor de busca.
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <div className="page">
      <nav aria-label="Navegação estrutural" className="breadcrumb">
        <ol>
          <li>
            <Link href="/">Início</Link>
          </li>
          <li aria-current="page">O meu espaço</li>
        </ol>
      </nav>

      <header className={styles.hero}>
        <p className="eyebrow">Personalização</p>
        <h1>O meu espaço</h1>
        <p className="lead">
          A BitRaiz personaliza-se sem te pedir uma conta. Guarda o que te
          interessa e volta quando precisares.
        </p>
      </header>

      <MeuEspacoClient />

      <div style={{ marginTop: "2rem" }}>
        <StudyChecklist />
      </div>

      <p className="cluster">
        <Link href="/forum">Ir ao fórum da turma</Link>
        {" · "}
        <Link href="/laboratorios">Ver laboratórios</Link>
        {" · "}
        <Link href="/">Voltar ao início</Link>
      </p>
    </div>
  );
}
