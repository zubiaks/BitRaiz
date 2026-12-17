/**
 * BitRaiz
 *
 * Responsabilidade:
 * O que as páginas e as rotas usam dos espaços: obter o armazenamento e
 * garantir a pertença.
 *
 * Não há `hasSpace(userId, slug)` exportado. A verificação vive no
 * armazenamento, que devolve `null` em vez de recusar — porque uma rota que
 * pode esquecer-se de perguntar é uma rota que um dia se esquece.
 *
 * Dependências:
 * - lib/spaces/store
 * - lib/spaces/stores/postgres-spaces
 *
 * Utilizado por:
 * - app/espacos/*, app/api/espacos/*
 */

import "server-only";

import type { SpaceStore } from "@/lib/spaces/store";

let cached: Promise<SpaceStore> | null = null;

export function spacesEnabled(): boolean {
  return Boolean(process.env.COMMUNITY_DATABASE_URL?.trim());
}

export async function getSpaceStore(): Promise<SpaceStore> {
  if (!cached) {
    cached = (async () => {
      try {
        const [{ getPostgresDialect }, { PostgresSpaceStore }] =
          await Promise.all([
            import("@/lib/db/postgres"),
            import("@/lib/spaces/stores/postgres-spaces"),
          ]);
        return new PostgresSpaceStore(await getPostgresDialect());
      } catch (error) {
        cached = null;
        throw error;
      }
    })();
  }
  return cached;
}

/** Só para testes. */
export function resetSpaceStore(): void {
  cached = null;
}

export type { SpaceStore, SpaceView } from "@/lib/spaces/store";
export * from "@/lib/spaces/types";
