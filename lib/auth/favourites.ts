/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contrato dos favoritos guardados numa conta. É o par de
 * `lib/personal/store.ts` para quem tem sessão: mesmos pares `(kind, slug)`,
 * outro sítio.
 *
 * Porque é que isto é só um contrato: a migração do browser para a conta não
 * pode ser uma tradução de dados — é copiar pares. Manter a forma igual dos
 * dois lados é o que garante que um dia se pode mudar de armazenamento sem
 * tocar em nenhuma página.
 *
 * Dependências:
 * - lib/personal/types (PersonalKind, SavedItem)
 *
 * Utilizado por:
 * - lib/auth/index.ts
 * - app/api/favoritos/route.ts
 */

import type { PersonalKind, SavedItem } from "@/lib/personal/types";

export type FavouriteStore = {
  list: (userId: string) => Promise<SavedItem[]>;
  add: (userId: string, item: SavedItem) => Promise<void>;
  remove: (userId: string, kind: PersonalKind, slug: string) => Promise<void>;
  /** Importação do browser: devolve quantos entraram de novo. */
  merge: (userId: string, items: SavedItem[]) => Promise<number>;
};
