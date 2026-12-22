"use client";

/**
 * BitRaiz
 *
 * Responsabilidade:
 * Levar os favoritos do browser para a conta, quando o leitor tem sessão.
 *
 * Duas regras que não se negociam:
 * 1. **Nunca apaga nada.** Copia pares `(kind, slug)` para a conta; o que
 *    está no browser fica onde está. Quem quiser limpar tem o botão próprio.
 * 2. **É idempotente.** A rota faz `on conflict do nothing`, e o resultado é
 *    `added` — carregar duas vezes não duplica nem inventa números.
 *
 * O servidor é a fonte de verdade do estado da conta; o browser continua a
 * ser a fonte de verdade do que ainda não foi copiado. Por isso isto não é
 * uma sincronização — é uma migração, e uma migração tem fim.
 *
 * Dependências:
 * - lib/personal/types
 * - app/api/favoritos
 */

import { useCallback, useEffect, useState } from "react";
import { usePersonal } from "@/components/personal/PersonalProvider";
import type { SavedItem } from "@/lib/personal/types";

export type AccountFavourites = {
  /** `null` enquanto se está a decidir se há conta. */
  signedIn: boolean | null;
  /** Favoritos que existem na conta e ainda não no browser. */
  pending: SavedItem[];
  importing: boolean;
  message: string | null;
  importToAccount: () => Promise<void>;
  refresh: () => Promise<void>;
};

export function useAccountFavourites(): AccountFavourites {
  const { state } = usePersonal();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [pending, setPending] = useState<SavedItem[]>([]);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/favoritos", {
        headers: { accept: "application/json" },
      });

      if (response.status === 401) {
        setSignedIn(false);
        setPending([]);
        return;
      }

      if (!response.ok) return;

      const data = (await response.json()) as { items?: SavedItem[] };
      const remote = Array.isArray(data.items) ? data.items : [];
      setSignedIn(true);
      setPending(remote);
    } catch {
      // Sem rede: fica como está, sem mensagem de erro. Isto é um extra.
    }
  }, []);

  // O `load` só escreve estado depois de um `await`, por isso o primeiro
  // setState nunca acontece de forma síncrona dentro do efeito — é o que o
  // lint não consegue ver sozinho. O comentário existe para quem o apagar.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- [useAccountFavourites.ts] motivo: load() só seta estado depois do await do fetch, sem ciclo síncrono | rever quando: extrair a recuperação inicial para uma chamada explícita
    void load();
  }, [load]);

  const importToAccount = useCallback(async () => {
    setImporting(true);
    setMessage(null);

    try {
      const response = await fetch("/api/favoritos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ items: state.favourites }),
      });

      if (!response.ok) {
        setMessage("Não consegui copiar os favoritos. Tenta outra vez.");
        return;
      }

      const data = (await response.json()) as { added?: number };
      const added = data.added ?? 0;

      setMessage(
        added === 0
          ? "Já estava tudo na conta. Nada mudou."
          : `${added} ${added === 1 ? "favorito copiado" : "favoritos copiados"} para a conta.`,
      );

      await load();
    } catch {
      setMessage("Não consegui copiar os favoritos. Verifica a ligação.");
    } finally {
      setImporting(false);
    }
  }, [state.favourites, load]);

  // Um favorito vindo da conta que não está no browser é o que falta mostrar
  // aqui: quem entra noutro computador vê o que guardou no primeiro.
  const known = new Set(
    state.favourites.map((item) => `${item.kind}:${item.slug}`),
  );
  const missing = pending.filter(
    (item) => !known.has(`${item.kind}:${item.slug}`),
  );

  return {
    signedIn,
    pending: missing,
    importing,
    message,
    importToAccount,
    refresh: load,
  };
}
