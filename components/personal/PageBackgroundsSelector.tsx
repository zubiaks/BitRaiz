"use client";

/**
 * BitRaiz
 *
 * Seleção de fundos (backgrounds) para o topo da página.
 *
 * Existem 3 fundos disponíveis. O utilizador pode escolher quais quer
 * apresentar. A preferência é guardada em localStorage.
 */

import { useEffect, useState } from "react";
import styles from "./PageBackgroundsSelector.module.css";

const STORAGE_KEY = "bitraiz_page_backgrounds";

type BackgroundId = "claro" | "escuro" | "ambar";

const BACKGROUNDS: Array<{
  id: BackgroundId;
  label: string;
  hint: string;
}> = [
  { id: "claro", label: "Claro", hint: "Fundo branco suave" },
  { id: "escuro", label: "Escuro", hint: "Fundo escuro, contraste alto" },
  { id: "ambar", label: "Ambar", hint: "Tons âmbar profundos" },
];

export default function PageBackgroundsSelector() {
  const [enabled, setEnabled] = useState<Record<BackgroundId, boolean>>(() => {
    if (typeof window === "undefined") {
      return { claro: true, escuro: true, ambar: false };
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<BackgroundId, boolean>>;
        return { claro: true, escuro: true, ambar: false, ...parsed };
      }
    } catch {
      // Ignora erro de leitura.
    }
    return { claro: true, escuro: true, ambar: false };
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(enabled));
    } catch {
      // Sem armazenamento.
    }
  }, [enabled]);

  function toggle(id: BackgroundId) {
    setEnabled((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section aria-labelledby="definicoes-fundos">
      <h2 id="definicoes-fundos" className={styles.title}>
        Fundos da página
      </h2>
      <p className={styles.desc}>
        Escolhe quais fundos queres ver disponíveis no topo da página.
        Seleciona até 3 opções entre os fundos disponíveis.
      </p>
      <div className={styles.backgroundsGrid}>
        {BACKGROUNDS.map((bg) => (
          <label
            key={bg.id}
            className={`${styles.backgroundOption}${
              enabled[bg.id] ? ` ${styles.active}` : ""
            }`}
          >
            <input
              type="checkbox"
              checked={enabled[bg.id]}
              onChange={() => toggle(bg.id)}
            />
            <div className={styles.content}>
              <strong>{bg.label}</strong>
              <span>{bg.hint}</span>
            </div>
          </label>
        ))}
      </div>
      <p className={styles.note}>
        {Object.values(enabled).filter(Boolean).length} de 3 fundos ativos.
      </p>
    </section>
  );
}
