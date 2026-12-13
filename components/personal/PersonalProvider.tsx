"use client";

/**
 * BitRaiz
 *
 * Responsabilidade:
 * Distribuir o estado pessoal por toda a aplicação, sem repetir leituras do
 * localStorage e sem provocar erros de hidratação.
 *
 * Regra de hidratação: o primeiro render usa sempre o estado vazio (igual ao
 * do servidor); o estado real é lido num efeito, depois da hidratação. É o
 * que evita a divergência entre HTML estático e DOM.
 *
 * Dependências:
 * - lib/personal/store
 * - lib/personal/types
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  addToCollection,
  clearArticleRead as clearArticleReadInState,
  createCollection as createCollectionInState,
  deleteCollection as deleteCollectionInState,
  isFavourite,
  markArticleRead as markArticleReadInState,
  readState,
  recordVisit,
  removeFromCollection as removeFromCollectionInState,
  renameCollection as renameCollectionInState,
  setLabStep,
  setPreferences,
  toggleFavourite,
  writeState,
} from "@/lib/personal/store";
import { pushFavourite, removeFavourite } from "@/lib/personal/favourites-api";
import {
  EMPTY_STATE,
  type PersonalKind,
  type PersonalPreferences,
  type PersonalState,
} from "@/lib/personal/types";

type PersonalContextValue = {
  state: PersonalState;
  /** `false` até o estado real estar lido — evita piscar a interface. */
  ready: boolean;
  isFavourite: (kind: PersonalKind, slug: string) => boolean;
  /**
   * Guarda ou remove. Escreve **sempre** no browser e, em paralelo, tenta a
   * conta. Falhar a conta não desfaz nada: o favorito local fica, e a
   * importação em `/meu-espaco` volta a tentar.
   */
  toggleFavourite: (kind: PersonalKind, slug: string) => void;
  visit: (kind: PersonalKind, slug: string) => void;
  setPreferences: (patch: Partial<PersonalPreferences>) => void;
  setLabStep: (slug: string, step: number, done: boolean) => void;
  /** Marca o artigo como lido. `source` decide se conta como automático. */
  markArticleRead: (slug: string, source?: "auto" | "manual") => void;
  /** Desfaz a leitura do artigo. */
  clearArticleRead: (slug: string) => void;
  /** Substitui o estado inteiro — usado pela importação de um ficheiro. */
  replaceState: (next: PersonalState) => void;

  // ── Coleções ─────────────────────────────────────────────────────────
  /** Cria uma coleção vazia. Nome vazio → no-op. */
  createCollection: (name: string) => void;
  /** Apaga uma coleção. Id inexistente → no-op. */
  deleteCollection: (id: string) => void;
  /** Muda o nome. Nome vazio ou id inexistente → no-op. */
  renameCollection: (id: string, name: string) => void;
  /** Adiciona um item. Duplicado ou id inexistente → no-op. */
  addToCollection: (id: string, kind: PersonalKind, slug: string) => void;
  /** Remove um item. Item ou id inexistente → no-op. */
  removeFromCollection: (id: string, kind: PersonalKind, slug: string) => void;
};

const PersonalContext = createContext<PersonalContextValue | null>(null);

export default function PersonalProvider({
  children,
}: {
  children: ReactNode;
}) {
  // O servidor não tem localStorage: o primeiro render é sempre o estado
  // vazio. O estado real chega depois da hidratação, por um evento do
  // browser — não por setState síncrono dentro do efeito, que provocaria
  // renders em cascata.
  const [state, setState] = useState<PersonalState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setState(readState());
      setReady(true);
    };

    // O evento `storage` não dispara no separador que escreve, por isso o
    // primeiro carregamento precisa de um empurrão.
    const frame = window.requestAnimationFrame(sync);
    window.addEventListener("storage", sync);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Toda a escrita passa por aqui: um sítio só, uma persistência só.
  const update = useCallback(
    (next: (current: PersonalState) => PersonalState) => {
      setState((current) => {
        const value = next(current);
        writeState(value);
        return value;
      });
    },
    [],
  );

  const visit = useCallback(
    (kind: PersonalKind, slug: string) =>
      update((current) => recordVisit(current, kind, slug)),
    [update],
  );

  const setLabStepProgress = useCallback(
    (slug: string, step: number, done: boolean) =>
      update((current) => setLabStep(current, slug, step, done)),
    [update],
  );

  const markArticleRead = useCallback(
    (slug: string, source: "auto" | "manual" = "auto") =>
      update((current) => markArticleReadInState(current, slug, source)),
    [update],
  );

  const clearArticleRead = useCallback(
    (slug: string) =>
      update((current) => clearArticleReadInState(current, slug)),
    [update],
  );

  // ── Coleções ───────────────────────────────────────────────────────────
  // Wrappers triviais de `update()` — cada um corresponde a uma função pura
  // do `store.ts`. O prefixo `InState` no import evita confusão com o nome
  // do método do contexto (que é o que a UI chama).

  const createCollection = useCallback(
    (name: string) =>
      update((current) => createCollectionInState(current, name)),
    [update],
  );

  const deleteCollection = useCallback(
    (id: string) => update((current) => deleteCollectionInState(current, id)),
    [update],
  );

  const renameCollection = useCallback(
    (id: string, name: string) =>
      update((current) => renameCollectionInState(current, id, name)),
    [update],
  );

  const addItemToCollection = useCallback(
    (id: string, kind: PersonalKind, slug: string) =>
      update((current) => addToCollection(current, id, kind, slug)),
    [update],
  );

  const removeItemFromCollection = useCallback(
    (id: string, kind: PersonalKind, slug: string) =>
      update((current) => removeFromCollectionInState(current, id, kind, slug)),
    [update],
  );

  const value = useMemo<PersonalContextValue>(
    () => ({
      state,
      ready,
      isFavourite: (kind, slug) => isFavourite(state, kind, slug),
      toggleFavourite: (kind, slug) => {
        // O estado anterior decide qual dos dois pedidos fazer: o
        // `update` é assíncrono na renderização, mas o `isFavourite`
        // de agora é a verdade do que o utilizador acabou de ver.
        const wasFavourite = isFavourite(state, kind, slug);

        update((current) => toggleFavourite(current, kind, slug));

        // Sem sessão a rota responde 401 e não acontece nada — é o
        // caminho de quem não tem conta, não um erro.
        void (wasFavourite
          ? removeFavourite(kind, slug)
          : pushFavourite(kind, slug));
      },
      visit,
      setPreferences: (patch) =>
        update((current) => setPreferences(current, patch)),
      replaceState: (next) => update(() => next),
      setLabStep: setLabStepProgress,
      markArticleRead,
      clearArticleRead,
      createCollection,
      deleteCollection,
      renameCollection,
      addToCollection: addItemToCollection,
      removeFromCollection: removeItemFromCollection,
    }),
    [
      state,
      ready,
      update,
      visit,
      setLabStepProgress,
      markArticleRead,
      clearArticleRead,
      createCollection,
      deleteCollection,
      renameCollection,
      addItemToCollection,
      removeItemFromCollection,
    ],
  );

  return (
    <PersonalContext.Provider value={value}>
      {children}
    </PersonalContext.Provider>
  );
}

/** Hook de acesso. Fora do provider devolve um estado inerte, não lança. */
export function usePersonal(): PersonalContextValue {
  const context = useContext(PersonalContext);

  if (context) return context;

  return {
    state: EMPTY_STATE,
    ready: false,
    isFavourite: () => false,
    toggleFavourite: () => {},
    replaceState: () => {},
    visit: () => {},
    setPreferences: () => {},
    setLabStep: () => {},
    markArticleRead: () => {},
    clearArticleRead: () => {},
    createCollection: () => {},
    deleteCollection: () => {},
    renameCollection: () => {},
    addToCollection: () => {},
    removeFromCollection: () => {},
  };
}
