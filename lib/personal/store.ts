"use client";

/**
 * Camada Zero
 *
 * Responsabilidade:
 * Guardar o estado pessoal do leitor no browser (localStorage), para que a
 * experiência seja personalizada sem exigir conta.
 *
 * Porque é que isto existe antes das contas: personalizar não pode depender de
 * registo. Um leitor que guarda um recurso hoje é um leitor que volta amanhã —
 * e no dia em que houver conta, o que guardou migra.
 *
 * Dependências:
 * - lib/personal/types (contrato)
 *
 * Utilizado por:
 * - components/personal/PersonalProvider.tsx
 */

import {
  DEFAULT_PREFERENCES,
  EMPTY_STATE,
  normaliseState,
  type LabProgress,
  type PersonalKind,
  type PersonalPreferences,
  type PersonalState,
  type SavedItem,
} from "@/lib/personal/types";

/** Muda quando o formato mudar de forma incompatível. */
export const STORAGE_KEY = "camada-zero:personal:v1";

function canStore(): boolean {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    // Modo privado de alguns browsers lança ao aceder a localStorage.
    return false;
  }
}

export function readState(): PersonalState {
  if (!canStore()) return { ...EMPTY_STATE };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_STATE };
    return normaliseState(JSON.parse(raw));
  } catch {
    return { ...EMPTY_STATE };
  }
}

export function writeState(state: PersonalState): void {
  if (!canStore()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Cota cheia ou bloqueado: falhar em silêncio é melhor do que quebrar a página.
  }
}

export function toggleFavourite(
  state: PersonalState,
  kind: PersonalKind,
  slug: string,
): PersonalState {
  const exists = state.favourites.some(
    (item) => item.kind === kind && item.slug === slug,
  );

  return {
    ...state,
    favourites: exists
      ? state.favourites.filter(
          (item) => !(item.kind === kind && item.slug === slug),
        )
      : [
          { kind, slug, savedAt: new Date().toISOString() } satisfies SavedItem,
          ...state.favourites,
        ],
  };
}

export function isFavourite(
  state: PersonalState,
  kind: PersonalKind,
  slug: string,
): boolean {
  return state.favourites.some(
    (item) => item.kind === kind && item.slug === slug,
  );
}

/** Histórico: guarda os últimos 50, sem repetições. */
export function recordVisit(
  state: PersonalState,
  kind: PersonalKind,
  slug: string,
): PersonalState {
  const now = new Date().toISOString();
  const others = state.history.filter(
    (item) => !(item.kind === kind && item.slug === slug),
  );

  return {
    ...state,
    history: [
      { kind, slug, savedAt: now } satisfies SavedItem,
      ...others,
    ].slice(0, 50),
  };
}

export function setPreferences(
  state: PersonalState,
  patch: Partial<PersonalPreferences>,
): PersonalState {
  return {
    ...state,
    preferences: { ...state.preferences, ...patch },
  };
}

export function setLabStep(
  state: PersonalState,
  slug: string,
  step: number,
  done: boolean,
): PersonalState {
  const existing = state.labs.find((entry) => entry.slug === slug);
  const steps = new Set(existing?.steps ?? []);

  if (done) steps.add(step);
  else steps.delete(step);

  const updated: LabProgress = {
    slug,
    steps: [...steps].sort((a, b) => a - b),
    completedAt: existing?.completedAt ?? null,
  };

  return {
    ...state,
    labs: existing
      ? state.labs.map((entry) => (entry.slug === slug ? updated : entry))
      : [...state.labs, updated],
  };
}

/**
 * Exporta o estado para JSON. Serve para o leitor guardar uma cópia **e** para
 * migrar para a conta quando ela existir — é o mesmo formato.
 */
export function exportState(state: PersonalState): string {
  return JSON.stringify(state, null, 2);
}

export function clearState(): void {
  if (!canStore()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // nada a fazer
  }
}

export { DEFAULT_PREFERENCES };
