"use client";

import { usePersonal } from "@/components/personal/PersonalProvider";
import type { PersonalKind } from "@/lib/personal/types";
import styles from "./ReadingProgress.module.css";

type Props = {
  kind: Extract<PersonalKind, "artigo" | "recurso" | "projeto">;
  slug: string;
};

export default function ReadingProgress({ kind, slug }: Props) {
  const { ready, isCompleted, toggleCompleted } = usePersonal();
  const completed = isCompleted(kind, slug);

  return (
    <button
      type="button"
      className={styles.button}
      data-completed={completed}
      disabled={!ready}
      aria-pressed={completed}
      onClick={() => toggleCompleted(kind, slug)}
    >
      <span aria-hidden="true">{completed ? "✓" : "○"}</span>
      {completed ? "Concluído" : "Marcar como concluído"}
    </button>
  );
}
