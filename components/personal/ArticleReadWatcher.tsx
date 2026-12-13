"use client";

/**
 * BitRaiz
 *
 * Responsabilidade:
 * Marca o artigo como lido quando o leitor chega ao fim do texto.
 *
 * Como decide: observa um marcador colocado depois do corpo do artigo (ver
 * `WikiArticle`). Quando o marcador entra no ecrã, o artigo foi lido até ao
 * fim. Não se usa percentagem de scroll — muda com o tamanho do ecrã, com a
 * fonte do sistema e com o conteúdo, e um número desses aponta para o sítio
 * errado. O fim do texto é o fim do texto em qualquer ecrã.
 *
 * Porque não marca logo ao abrir: um artigo que conta como lido por ter sido
 * aberto não é um indicador de leitura, é um contador de cliques.
 *
 * Dependências:
 * - components/personal/PersonalProvider (guardar)
 *
 * Utilizado por:
 * - app/wiki/[...slug]/page.tsx
 */

import { useEffect } from "react";
import { usePersonal } from "@/components/personal/PersonalProvider";

type Props = {
  /** Id do elemento que marca o fim do texto. */
  targetId: string;
  slug: string;
};

export default function ArticleReadWatcher({ targetId, slug }: Props) {
  const { ready, state, markArticleRead } = usePersonal();
  const alreadyRead = state.articles.some(
    (entry) => entry.slug === slug && entry.readAt !== null,
  );

  useEffect(() => {
    // Já lido: não vale a pena observar. O botão continua a poder desmarcar.
    if (!ready || alreadyRead) return;

    const target = document.getElementById(targetId);
    if (!target) return;

    // Sem IntersectionObserver (browsers muito antigos), não se inventa uma
    // marca de leitura: fica só o botão manual.
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          markArticleRead(slug, "auto");
          observer.disconnect();
        }
      },
      // Um pouco de margem para não exigir que o último pixel apareça.
      { rootMargin: "0px 0px -10% 0px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [alreadyRead, markArticleRead, ready, slug, targetId]);

  return null;
}
