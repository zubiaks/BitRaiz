/**
 * BitRaiz
 *
 * Responsabilidade:
 * Favoritos de uma conta em Postgres, sobre a tabela `favourites` da migração
 * 0001.
 *
 * Notas:
 * - A chave primária é (user_id, kind, slug): guardar duas vezes o mesmo
 *   favorito é um `on conflict do nothing`, não um erro a tratar.
 * - `merge` existe para a importação do browser. É idempotente de propósito:
 *   um utilizador que carregue duas vezes no botão não fica com duplicados.
 *
 * Dependências:
 * - lib/db/dialect
 * - lib/auth/favourites
 *
 * Utilizado por:
 * - lib/auth/index.ts
 */

import "server-only";

import type { Dialect } from "@/lib/db/dialect";
import type { FavouriteStore } from "@/lib/auth/favourites";
import type { PersonalKind, SavedItem } from "@/lib/personal/types";

const KINDS = new Set<string>(["recurso", "artigo", "laboratorio", "projeto"]);

function toItem(row: Record<string, unknown>): SavedItem {
  return {
    kind: row.kind as PersonalKind,
    slug: String(row.slug),
    savedAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at ?? new Date().toISOString()),
  };
}

export class PostgresFavouriteStore implements FavouriteStore {
  readonly kind = "postgres:favourites";

  constructor(private readonly db: Dialect) {}

  async list(userId: string): Promise<SavedItem[]> {
    const { rows } = await this.db.query(
      `select kind, slug, created_at
         from favourites
        where user_id = $1
        order by created_at desc`,
      [userId],
    );
    return rows.map(toItem);
  }

  async add(userId: string, item: SavedItem): Promise<void> {
    if (!KINDS.has(item.kind)) return;
    await this.db.query(
      `insert into favourites (user_id, kind, slug, created_at)
       values ($1, $2, $3, $4)
       on conflict (user_id, kind, slug) do nothing`,
      [userId, item.kind, item.slug, item.savedAt],
    );
  }

  async remove(
    userId: string,
    kind: PersonalKind,
    slug: string,
  ): Promise<void> {
    await this.db.query(
      `delete from favourites where user_id = $1 and kind = $2 and slug = $3`,
      [userId, kind, slug],
    );
  }

  async merge(userId: string, items: SavedItem[]): Promise<number> {
    const before = await this.list(userId);
    const existing = new Set(before.map((item) => `${item.kind}:${item.slug}`));

    let added = 0;
    for (const item of items) {
      const key = `${item.kind}:${item.slug}`;
      if (existing.has(key)) continue;
      if (!KINDS.has(item.kind)) continue;

      await this.add(userId, item);
      existing.add(key);
      added += 1;
    }

    return added;
  }
}
