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
 * - é um grupo de botões de rádio com nome único por instância (`useId`),
 *   evitando colisões quando existem múltiplos seletores montados;
 * - a escolha é anunciada por `aria-live`;
 * - funciona por teclado (setas), como qualquer radiogroup.
 */

import { useEffect, useId, useState } from "react";
import {
  THEME_KEY,
  resolveTheme,
  type ThemeChoice,
} from "@/lib/personal/theme";
import { LEGACY_STORAGE_KEYS } from "@/lib/site";
import styles from "./ThemeToggle.module.css";

const THEME_CHANGE_EVENT = "bitraiz:theme-change";

const OPTIONS: Array<{ value: ThemeChoice; label: string; hint: string }> = [
  { value: "dark", label: "Escuro", hint: "Fundo escuro, texto claro" },
  { value: "light", label: "Claro", hint: "Fundo claro, texto escuro" },
  { value: "ambar", label: "Ambar", hint: "Tons âmbar profundos, noite quente" },
];

function applyTheme(choice: ThemeChoice) {
  const prefersLight = window.matchMedia(
    "(prefers-color-scheme: light)",
  ).matches;
  const resolved = resolveTheme(choice, prefersLight);

  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.style.colorScheme = resolved;
}

function persistAndApplyTheme(choice: ThemeChoice) {
  applyTheme(choice);

  try {
    window.localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Sem armazenamento: a escolha vale para esta sessão.
  }

  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

function readChoice(): ThemeChoice {
  try {
    // A chave antiga conta: quem escolheu tema antes da mudança de nome
    // não volta a ver o tema por omissão.
    const raw =
      window.localStorage.getItem(THEME_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEYS.theme);
    return raw === "light" || raw === "dark" || raw === "auto" || raw === "ambar" ? raw : "auto";
  } catch {
    return "auto";
  }
}

/**
 * `compact` é a variante do cabeçalho: sem legenda visível (o espaço é
 * escasso e o rótulo repete-se em cada botão) e com os três botões mais
 * estreitos. A legenda continua no DOM para leitores de ecrã.
 */
export default function ThemeToggle({
  compact = false,
  userRole = "member",
}: {
  compact?: boolean;
  /** Papel do utilizador. Não-admins veem apenas claro/escuro; admins veem também ambar. */
  userRole?: string;
}) {
  const groupId = useId();
  const [choice, setChoice] = useState<ThemeChoice>("auto");
  const [ready, setReady] = useState(false);

  const isAdmin = userRole === "admin";

  const options = isAdmin
    ? OPTIONS
    : OPTIONS.filter((o) => o.value !== "ambar");

  useEffect(() => {
    const sync = () => {
      const current = readChoice();
      // Não-admin nunca deve ficar com ambar selecionado.
      if (!isAdmin && current === "ambar") {
        persistAndApplyTheme("dark");
        setChoice("dark");
        setReady(true);
        return;
      }
      setChoice(current);
      applyTheme(current);
      setReady(true);
    };

    const frame = window.requestAnimationFrame(sync);
    const media = window.matchMedia("(prefers-color-scheme: light)");

    const handleSystemChange = () => {
      if (readChoice() === "auto") {
        applyTheme("auto");
      }
    };

    window.addEventListener("storage", sync);
    window.addEventListener(THEME_CHANGE_EVENT, sync);
    media.addEventListener("change", handleSystemChange);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", sync);
      window.removeEventListener(THEME_CHANGE_EVENT, sync);
      media.removeEventListener("change", handleSystemChange);
    };
  }, [isAdmin]);

  function select(next: ThemeChoice) {
    if (!isAdmin && next === "ambar") return;
    setChoice(next);
    persistAndApplyTheme(next);
  }

  return (
    <fieldset
      className={`${styles.group} ${compact ? styles.compact : ""}`}
      disabled={!ready}
    >
      <legend className={compact ? styles.srOnly : styles.legend}>Tema</legend>

      <div className={styles.options}>
        {options.map((option) => (
          <label
            key={option.value}
            className={styles.option}
            data-active={choice === option.value}
            title={option.hint}
          >
            <input
              type="radio"
              name={`tema-${groupId}`}
              value={option.value}
              checked={choice === option.value}
              onChange={() => select(option.value)}
              disabled={!isAdmin && option.value === "ambar"}
            />
            <span>{option.label}</span>
            {!isAdmin && option.value === "ambar" && (
              <span className={styles.locked}>bloqueado</span>
            )}
          </label>
        ))}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {ready
          ? `Tema: ${choice === "dark" ? "escuro" : choice === "light" ? "claro" : "ambar"}.`
          : ""}
      </p>
    </fieldset>
  );
}
