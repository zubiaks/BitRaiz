import Link from "next/link";
import type { Metadata } from "next";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Página não encontrada",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className={styles.wrapper}>
      <div className={styles.content}>
        <p className={styles.code} aria-hidden="true">
          404
        </p>
        <h1 className={styles.title}>Página não encontrada</h1>
        <p className={styles.description}>
          O endereço que procuras não existe, foi movido, ou nunca esteve aqui.
        </p>
        <nav className={styles.links} aria-label="Sugestões">
          <Link href="/" className={styles.primary}>
            Voltar à página inicial
          </Link>
          <Link href="/wiki" className={styles.secondary}>
            Explorar a wiki
          </Link>
          <Link href="/recursos" className={styles.secondary}>
            Ver recursos
          </Link>
        </nav>
      </div>
    </main>
  );
}
