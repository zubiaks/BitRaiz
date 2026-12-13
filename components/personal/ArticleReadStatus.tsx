"use client";

/**
 * BitRaiz
 *
 * Responsabilidade:
 * Indicador de leitura de um artigo. Mostra se o leitor já o leu e deixa-o
 * desfazer — ou marcar à mão, para quem prefere dizer «li» sem chegar ao fim
 * (ou para quem lê com leitor de ecrã e não faz scroll da mesma maneira).
 *
 * Duas fontes, uma verdade:
 * - automático, quando o leitor chega ao fim do texto (ver `ArticleReadWatcher`);
 * - manual, quando carrega no botão.
 * O estado guardado é o mesmo; só muda a origem.
 *
 * Acessibilidade:
 * - `aria-pressed` diz o estado sem depender da cor;
 * - o rótulo diz o que o botão faz **agora**;
 * - a mudança é anunciada por uma região `aria-live`.
 */

import { useState } from "react";
import { usePersonal } from "@/components/personal/PersonalProvider";
import { isArticleRead } from "@/lib/personal/types";
import styles from "./ArticleReadStatus.module.css";

type Props = {
  slug: string;
  title: string;
};

export default function ArticleReadStatus({ slug, title }: Props) {
  const { ready, state, markArticleRead, clearArticleRead } = usePersonal();
  const [announcement, setAnnouncement] = useState("");

  const progress = state.articles.find((entry) => entry.slug === slug);
  const read = ready && isArticleRead(progress);

  function handleClick() {
    if (read) {
      clearArticleRead(slug);
      setAnnouncement("Marcado como não lido.");
    } else {
      markArticleRead(slug, "manual");
      setAnnouncement("Marcado como lido.");
    }
  }

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        data-active={read}
        aria-pressed={read}
        onClick={handleClick}
        disabled={!ready}
      >
        <span aria-hidden="true" className={styles.icon}>
          {read ? "✓" : "○"}
        </span>
        <span>{read ? "Lido" : "Marcar como lido"}</span>
        <span className="sr-only"> — {title}</span>
      </button>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
