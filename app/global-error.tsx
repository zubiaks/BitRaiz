"use client";

import { useEffect } from "react";

/**
 * Última fronteira de erro: substitui o `layout.tsx` por completo, por isso
 * tem de trazer o seu próprio `<html>` e `<body>`.
 *
 * Sem este ficheiro, o Next usa um documento mínimo sem `lang`, sem estilos e
 * sem o tema escuro — a página de erro mais rara era também a mais feia.
 *
 * Cores hardcoded (não `var(--*)`): quando o `layout.tsx` falha, o
 * `globals.css` pode não ter chegado a carregar. Os valores seguem o tema
 * escuro atual (`globals.css`): `--bg-deep`, `--text`, `--danger`, `--muted`,
 * `--subtle`, `--link`, `--on-brand`, `--border`. Se o tema mudar, atualizar
 * aqui também — é o preço de ter uma página de erro que funciona sem CSS.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app/global-error]", error);
  }, [error]);

  return (
    <html lang="pt-PT">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "2rem 1rem",
          background: "#040a12",
          color: "#f5f8fc",
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <main style={{ maxWidth: "36rem", textAlign: "center" }}>
          <p
            aria-hidden="true"
            style={{
              fontSize: "5rem",
              fontWeight: 700,
              lineHeight: 1,
              color: "#ff8585",
              margin: "0 0 1rem",
            }}
          >
            500
          </p>
          <h1 style={{ fontSize: "1.75rem", margin: "0 0 1rem" }}>
            Algo correu mal
          </h1>
          <p
            style={{ color: "#a9bacb", lineHeight: 1.6, margin: "0 0 1.5rem" }}
          >
            Ocorreu um erro inesperado na aplicação. Podes tentar novamente ou
            voltar à página inicial.
          </p>

          {error.digest && (
            <p
              style={{
                color: "#7890a7",
                fontSize: ".85rem",
                margin: "0 0 1.5rem",
              }}
            >
              Referência: <code>{error.digest}</code>
            </p>
          )}

          <div
            style={{
              display: "flex",
              gap: ".75rem",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={reset}
              style={{
                padding: ".7rem 1.2rem",
                borderRadius: ".5rem",
                border: 0,
                background: "#8edfff",
                color: "#03101d",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Tentar novamente
            </button>
            {/* Navegação completa, não `<Link>`: nesta fronteira o router pode
                ser exactamente o que falhou. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- [global-error.tsx] motivo: erro global em que o router pode ser exactamente o que falhou; navegação completa necessária | rever quando: ter um router estável na fronteira de erro */}
            <a
              href="/"
              style={{
                padding: ".7rem 1.2rem",
                borderRadius: ".5rem",
                border: "1px solid #35536d",
                color: "#f5f8fc",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Ir para a página inicial
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
