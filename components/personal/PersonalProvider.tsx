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
  isCompleted,
  isFavourite,
  readState,
  recordVisit,
  setLabStep,
  setPreferences,
  toggleCompleted,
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
  isCompleted: (kind: PersonalKind, slug: string) => boolean;
  /**
   * Guarda ou remove. Escreve **sempre** no browser e, em paralelo, tenta a
   * conta. Falhar a conta não desfaz nada: o favorito local fica, e a
   * importação em `/meu-espaco` volta a tentar.
   */
  toggleFavourite: (kind: PersonalKind, slug: string) => void;
  toggleCompleted: (kind: PersonalKind, slug: string) => void;
  visit: (kind: PersonalKind, slug: string) => void;
  setPreferences: (patch: Partial<PersonalPreferences>) => void;
  setLabStep: (slug: string, step: number, done: boolean) => void;
  /** Substitui o estado inteiro — usado pela importação de um ficheiro. */
  replaceState: (next: PersonalState) => void;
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

  const value = useMemo<PersonalContextValue>(
    () => ({
      state,
      ready,
      isFavourite: (kind, slug) => isFavourite(state, kind, slug),
      isCompleted: (kind, slug) => isCompleted(state, kind, slug),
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
      toggleCompleted: (kind, slug) =>
        update((current) => toggleCompleted(current, kind, slug)),
      visit,
      setPreferences: (patch) =>
        update((current) => setPreferences(current, patch)),
      replaceState: (next) => update(() => next),
      setLabStep: setLabStepProgress,
    }),
    [state, ready, update, visit, setLabStepProgress],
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
    isCompleted: () => false,
    toggleFavourite: () => {},
    toggleCompleted: () => {},
    replaceState: () => {},
    visit: () => {},
    setPreferences: () => {},
    setLabStep: () => {},
  };
}
