"use client";

/**
 * Camada Zero
 *
 * Responsabilidade:
 * Botão de favorito. Guarda no browser (lib/personal) e anuncia o novo estado
 * a leitores de ecrã.
 *
 * Acessibilidade:
 * - `aria-pressed` indica o estado sem depender da cor;
 * - o rótulo acessível diz o que o botão faz **agora**, não o que fará;
 * - a mudança de estado é anunciada por uma região `aria-live`.
 */

import { useState } from "react";
import { usePersonal } from "@/components/personal/PersonalProvider";
import type { PersonalKind } from "@/lib/personal/types";
import styles from "./FavouriteButton.module.css";

type Props = {
  kind: PersonalKind;
  slug: string;
  title: string;
};

export default function FavouriteButton({ kind, slug, title }: Props) {
  const { isFavourite, toggleFavourite, ready } = usePersonal();
  const [announcement, setAnnouncement] = useState("");

  const active = ready && isFavourite(kind, slug);

  function handleClick() {
    toggleFavourite(kind, slug);
    setAnnouncement(
      active ? "Removido dos favoritos." : "Guardado nos favoritos.",
    );
  }

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        data-active={active}
        aria-pressed={active}
        onClick={handleClick}
        disabled={!ready}
      >
        <span aria-hidden="true" className={styles.icon}>
          {active ? "★" : "☆"}
        </span>
        <span>{active ? "Guardado" : "Guardar"}</span>
        <span className="sr-only"> — {title}</span>
      </button>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
