"use client";

import { useEffect } from "react";
import Link from "next/link";
import styles from "./error.module.css";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <div className={styles.wrapper}>
      <div className={styles.content}>
        <p className={styles.code} aria-hidden="true">
          500
        </p>
        <h1 className={styles.title}>Algo correu mal</h1>
        <p className={styles.description}>
          Ocorreu um erro inesperado. Podes tentar novamente ou voltar à página
          inicial.
        </p>

        {error.digest && (
          <p className={styles.digest}>
            Referência: <code>{error.digest}</code>
          </p>
        )}

        <div className={styles.actions}>
          <button type="button" onClick={reset} className={styles.primary}>
            Tentar novamente
          </button>
          <Link href="/" className={styles.secondary}>
            Ir para a página inicial
          </Link>
          <Link href="/contribuir" className={styles.secondary}>
            Reportar problema
          </Link>
        </div>
      </div>
    </div>
  );
}
