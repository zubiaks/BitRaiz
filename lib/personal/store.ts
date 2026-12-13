"use client";

/**
 * BitRaiz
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
 * - app/meu-espaco/MeuEspacoClient.tsx
 */

import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@/lib/site";
import {
  DEFAULT_PREFERENCES,
  EMPTY_STATE,
  normaliseState,
  type ArticleProgress,
  type Collection,
  type LabProgress,
  type PersonalKind,
  type PersonalPreferences,
  type PersonalState,
  type SavedItem,
} from "@/lib/personal/types";

/** Muda quando o formato mudar de forma incompatível. */
export const STORAGE_KEY = STORAGE_KEYS.personal;

/** Quantas coleções cabem no estado pessoal. */
const MAX_COLLECTIONS = 50;

/** Quantos itens cabem numa coleção. Evita que uma coleção seja "tudo". */
const MAX_ITEMS_PER_COLLECTION = 100;

function canStore(): boolean {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    // Modo privado de alguns browsers lança ao aceder a localStorage.
    return false;
  }
}

/**
 * Gera um id estável para uma coleção. Formato `col_<ms>_<random>`:
 * - `col_` é um prefixo legível, para depurar o localStorage a olho;
 * - `<ms>` é o timestamp em ms, para ordenar cronologicamente sem parse;
 * - `<random>` são 6 chars base36 (~2 mil milhões), para não colidir.
 *
 * Não é criptográfico — é um id local, num `localStorage` privado. Se um dia
 * for para a base de dados, o id passa a ser `uuid` gerado no servidor.
 */
function generateCollectionId(): string {
  return `col_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Lê o estado guardado.
 *
 * Migração: se a chave nova estiver vazia, procura a chave da identidade
 * anterior (quando o projeto se chamava Camada Zero). Quem guardou favoritos
 * antes da mudança de nome não os perde — e a chave antiga fica onde está,
 * porque apagar dados de outra pessoa não é decisão de um getter.
 */
export function readState(): PersonalState {
  if (!canStore()) return { ...EMPTY_STATE };

  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEYS.personal);
    if (!raw) return { ...EMPTY_STATE };
    return normaliseState(JSON.parse(raw));
  } catch {
    return { ...EMPTY_STATE };
  }
}

/**
 * Importa um estado exportado (JSON).
 *
 * Devolve o estado normalizado, ou `null` se o texto não for um estado
 * válido. Nunca lança: um ficheiro errado é um erro do utilizador a corrigir,
 * não uma página quebrada.
 */
export function importState(text: string): PersonalState | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null) return null;

  const state = normaliseState(parsed);
  const empty =
    state.favourites.length === 0 &&
    state.history.length === 0 &&
    state.labs.length === 0 &&
    state.collections.length === 0;

  // Um JSON válido mas sem nada dentro não é uma importação — é um engano.
  if (empty) return null;

  return state;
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

  const sortedSteps = [...steps].sort((a, b) => a - b);
  const updated: LabProgress = {
    slug,
    steps: sortedSteps,
    completedAt: [0, 1, 2].every((phase) => sortedSteps.includes(phase))
      ? (existing?.completedAt ?? new Date().toISOString())
      : null,
  };

  return {
    ...state,
    labs: existing
      ? state.labs.map((entry) => (entry.slug === slug ? updated : entry))
      : [...state.labs, updated],
  };
}

// ────────────────────────────────────────────────────────── leitura de artigos

/**
 * Marca um artigo como lido.
 *
 * `source` distingue quem o decidiu: `auto` quando o leitor chegou ao fim,
 * `manual` quando carregou em «Marcar como lido». O estado guardado só precisa
 * de saber se está lido; a origem serve para o botão saber o que oferecer a
 * seguir (desmarcar, ou marcar).
 *
 * Idempotente: marcar duas vezes não muda a data da primeira vez.
 */
export function markArticleRead(
  state: PersonalState,
  slug: string,
  source: "auto" | "manual" = "auto",
): PersonalState {
  const now = new Date().toISOString();
  const existing = state.articles.find((entry) => entry.slug === slug);

  const updated: ArticleProgress = {
    slug,
    readAt: existing?.readAt ?? (source === "auto" ? now : null),
    markedAt:
      source === "manual"
        ? (existing?.markedAt ?? now)
        : (existing?.markedAt ?? null),
  };

  return {
    ...state,
    articles: existing
      ? state.articles.map((entry) => (entry.slug === slug ? updated : entry))
      : [...state.articles, updated],
  };
}

/**
 * Desfaz a leitura de um artigo.
 *
 * Limpa as duas marcas: quem desmarca quer o artigo de volta ao início, não
 * meio lido. Um artigo que fica na lista é um artigo que conta como lido.
 */
export function clearArticleRead(
  state: PersonalState,
  slug: string,
): PersonalState {
  return {
    ...state,
    articles: state.articles.filter((entry) => entry.slug !== slug),
  };
}

/**
 * Quantos artigos estão lidos, e quantos desses foram marcados à mão.
 *
 * Devolve contagens em vez do estado para a interface não ter de repetir a
 * regra de `isArticleRead`.
 */
export function countArticlesRead(state: PersonalState): {
  total: number;
  manual: number;
} {
  const read = state.articles.filter(
    (entry) => entry.readAt !== null || entry.markedAt !== null,
  );

  return {
    total: read.length,
    manual: read.filter((entry) => entry.markedAt !== null).length,
  };
}

// ────────────────────────────────────────────────────────────── coleções

/**
 * Cria uma coleção vazia. Nome vazio depois de `trim()` → no-op: uma coleção
 * sem nome é pior do que não ter coleção. Limite de `MAX_COLLECTIONS` protege
 * o `localStorage` de crescer sem controlo.
 */
export function createCollection(
  state: PersonalState,
  name: string,
): PersonalState {
  const trimmed = name.trim();
  if (trimmed.length === 0) return state;
  if (state.collections.length >= MAX_COLLECTIONS) return state;

  const collection: Collection = {
    id: generateCollectionId(),
    name: trimmed,
    items: [],
    createdAt: new Date().toISOString(),
  };

  return {
    ...state,
    collections: [...state.collections, collection],
  };
}

/** Apaga uma coleção. Id inexistente → no-op. */
export function deleteCollection(
  state: PersonalState,
  id: string,
): PersonalState {
  if (!state.collections.some((col) => col.id === id)) return state;
  return {
    ...state,
    collections: state.collections.filter((col) => col.id !== id),
  };
}

/**
 * Muda o nome de uma coleção. Nome vazio → no-op; id inexistente → no-op.
 * Dois nomes iguais são permitidos: o leitor sabe o que está a fazer, e o
 * `id` é que distingue as coleções — o nome é editável por desenho.
 */
export function renameCollection(
  state: PersonalState,
  id: string,
  name: string,
): PersonalState {
  const trimmed = name.trim();
  if (trimmed.length === 0) return state;
  if (!state.collections.some((col) => col.id === id)) return state;

  return {
    ...state,
    collections: state.collections.map((col) =>
      col.id === id ? { ...col, name: trimmed } : col,
    ),
  };
}

/**
 * Adiciona um item a uma coleção. No-op se:
 * - a coleção não existir;
 * - o par `(kind, slug)` já estiver na coleção;
 * - a coleção já tiver `MAX_ITEMS_PER_COLLECTION`.
 *
 * O item é *acrescentado ao fim* — é uma lista curada, a ordem é do leitor.
 */
export function addToCollection(
  state: PersonalState,
  id: string,
  kind: PersonalKind,
  slug: string,
): PersonalState {
  const collection = state.collections.find((col) => col.id === id);
  if (!collection) return state;
  if (collection.items.length >= MAX_ITEMS_PER_COLLECTION) return state;
  if (
    collection.items.some((item) => item.kind === kind && item.slug === slug)
  ) {
    return state;
  }

  const item: SavedItem = {
    kind,
    slug,
    savedAt: new Date().toISOString(),
  };

  return {
    ...state,
    collections: state.collections.map((col) =>
      col.id === id ? { ...col, items: [...col.items, item] } : col,
    ),
  };
}

/** Remove um item de uma coleção. Coleção ou item inexistente → no-op. */
export function removeFromCollection(
  state: PersonalState,
  id: string,
  kind: PersonalKind,
  slug: string,
): PersonalState {
  const collection = state.collections.find((col) => col.id === id);
  if (!collection) return state;

  const next = collection.items.filter(
    (item) => !(item.kind === kind && item.slug === slug),
  );
  if (next.length === collection.items.length) return state;

  return {
    ...state,
    collections: state.collections.map((col) =>
      col.id === id ? { ...col, items: next } : col,
    ),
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
