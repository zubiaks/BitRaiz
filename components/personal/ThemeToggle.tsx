"use client";

/**
 * BitRaiz
 *
 * Responsabilidade:
 * Seletor de tema (escuro / claro / sistema). Escreve a escolha em
 * localStorage **e** aplica o atributo `data-theme` imediatamente, para o
 * utilizador ver a mudança sem recarregar.
 *
 * Acessibilidade:
 * - é um grupo de botões de rádio com nome acessível, não três <div>;
 * - a escolha é anunciada por `aria-live`;
 * - funciona por teclado (setas), como qualquer radiogroup.
 */

import { useEffect, useState } from "react";
import {
  THEME_KEY,
  resolveTheme,
  type ThemeChoice,
} from "@/lib/personal/theme";
import { LEGACY_STORAGE_KEYS } from "@/lib/site";
import styles from "./ThemeToggle.module.css";

const OPTIONS: Array<{ value: ThemeChoice; label: string; hint: string }> = [
  { value: "auto", label: "Sistema", hint: "Segue a definição do sistema" },
  { value: "dark", label: "Escuro", hint: "Fundo escuro, texto claro" },
  { value: "light", label: "Claro", hint: "Fundo claro, texto escuro" },
];

function applyTheme(choice: ThemeChoice) {
  const prefersLight = window.matchMedia(
    "(prefers-color-scheme: light)",
  ).matches;
  const resolved = resolveTheme(choice, prefersLight);

  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.style.colorScheme = resolved;

  try {
    window.localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Sem armazenamento: a escolha vale para esta sessão.
  }
}

function readChoice(): ThemeChoice {
  try {
    // A chave antiga conta: quem escolheu tema antes da mudança de nome
    // não volta a ver o tema por omissão.
    const raw =
      window.localStorage.getItem(THEME_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEYS.theme);
    return raw === "light" || raw === "dark" || raw === "auto" ? raw : "auto";
  } catch {
    return "auto";
  }
}

/**
 * `compact` é a variante do cabeçalho: sem legenda visível (o espaço é
 * escasso e o rótulo repete-se em cada botão) e com os três botões mais
 * estreitos. A legenda continua no DOM para leitores de ecrã.
 */
export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [choice, setChoice] = useState<ThemeChoice>("auto");
  const [ready, setReady] = useState(false);

  // Lido depois da hidratação: o servidor não sabe qual foi a escolha.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setChoice(readChoice());
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function select(next: ThemeChoice) {
    setChoice(next);
    applyTheme(next);
  }

  return (
    <fieldset
      className={`${styles.group} ${compact ? styles.compact : ""}`}
      disabled={!ready}
    >
      <legend className={compact ? styles.srOnly : styles.legend}>Tema</legend>

      <div className={styles.options}>
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={styles.option}
            data-active={choice === option.value}
            title={option.hint}
          >
            <input
              type="radio"
              name="tema"
              value={option.value}
              checked={choice === option.value}
              onChange={() => select(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {ready
          ? `Tema: ${choice === "auto" ? "sistema" : choice === "dark" ? "escuro" : "claro"}.`
          : ""}
      </p>
    </fieldset>
  );
}
