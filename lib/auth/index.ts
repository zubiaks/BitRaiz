/**
 * BitRaiz
 *
 * Responsabilidade:
 * O que as páginas e as rotas usam: quem está a ver a página, criar sessão,
 * terminar sessão. Escolhe a implementação do armazenamento e esconde o resto.
 *
 * Regra: nada fora de `lib/auth/` e das rotas de `app/api/auth/` toca num
 * token. `currentUser()` devolve o utilizador — nunca a sessão.
 *
 * Dependências:
 * - next/headers (cookies)
 * - react (cache)
 * - lib/auth/store (contrato)
 * - lib/auth/stores/postgres-store
 *
 * Utilizado por:
 * - app/perfil/page.tsx
 * - app/entrar/page.tsx
 * - components/auth/*
 */

import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";
import { randomUUID } from "node:crypto";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  cookieOptions,
  randomToken,
} from "@/lib/auth/tokens";
import type { AuthStore } from "@/lib/auth/store";
import type { FavouriteStore } from "@/lib/auth/favourites";
import type { ErasedAccount } from "@/lib/auth/store";
import type { AuthUser, StoredUser } from "@/lib/auth/types";
import { isSessionExpired, toAuthUser } from "@/lib/auth/types";

/** Sem base de dados não há contas — e dizê-lo é melhor que rebentar. */
export function authEnabled(): boolean {
  return Boolean(process.env.COMMUNITY_DATABASE_URL?.trim());
}

let cachedStore: Promise<AuthStore> | null = null;

export async function getAuthStore(): Promise<AuthStore> {
  if (!cachedStore) {
    cachedStore = (async () => {
      const [{ getPostgresDialect }, { PostgresAuthStore }] = await Promise.all(
        [
          import("@/lib/db/postgres"),
          import("@/lib/auth/stores/postgres-store"),
        ],
      );
      return new PostgresAuthStore(await getPostgresDialect());
    })().catch((error) => {
      cachedStore = null;
      throw error;
    });
  }
  return cachedStore;
}

/** Só para testes. */
export function resetAuthStore(): void {
  cachedStore = null;
  cachedFavourites = null;
}

/** O utilizador da sessão atual, ou `null`. Nunca lança. */
export const currentUser = cache(async (): Promise<AuthUser | null> => {
  if (!authEnabled()) return null;

  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const store = await getAuthStore();
    const session = await store.findSession(token);
    if (!session || isSessionExpired(session)) return null;

    const user = await store.findUserById(session.userId);
    return user ? toAuthUser(user) : null;
  } catch {
    // Base de dados em baixo não deve deitar a página abaixo: quem está a
    // ler um artigo continua a poder lê-lo, só não aparece como autenticado.
    return null;
  }
});

/** Cria a sessão e devolve o token para a rota pôr na cookie. */
export async function startSession(user: StoredUser): Promise<string> {
  const store = await getAuthStore();
  const token = randomToken();

  const createdAt = new Date();
  const expiresAt = new Date(
    createdAt.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  );

  await store.createSession({
    token,
    userId: user.id,
    createdAt: createdAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  });

  // Limpeza oportunista de sessões expiradas sem bloquear o login.
  void store.pruneExpiredSessions?.().catch(() => {});

  return token;
}

/** Termina a sessão do token. */
export async function endSession(token: string): Promise<void> {
  const store = await getAuthStore();
  await store.deleteSession(token);
}

let cachedFavourites: Promise<FavouriteStore> | null = null;

export async function getFavouriteStore(): Promise<FavouriteStore> {
  if (!cachedFavourites) {
    cachedFavourites = (async () => {
      const [{ getPostgresDialect }, { PostgresFavouriteStore }] =
        await Promise.all([
          import("@/lib/db/postgres"),
          import("@/lib/auth/stores/postgres-favourites"),
        ]);
      return new PostgresFavouriteStore(await getPostgresDialect());
    })().catch((error) => {
      cachedFavourites = null;
      throw error;
    });
  }
  return cachedFavourites;
}

/**
 * Apaga a conta e tudo o que só a ela pertence, e devolve o que apagou.
 *
 * A sessão é terminada antes: se o `delete` do utilizador falhar a meio, quem
 * pediu não fica com uma sessão a apontar para uma conta que já não existe.
 */
export async function eraseCurrentAccount(
  userId: string,
): Promise<ErasedAccount> {
  const [{ getPostgresDialect }, { eraseAccount }] = await Promise.all([
    import("@/lib/db/postgres"),
    import("@/lib/auth/stores/postgres-account"),
  ]);

  return eraseAccount(await getPostgresDialect(), userId);
}

/** Id para uma conta nova. `uuid` porque é o tipo da coluna desde a 0001. */
export function newUserId(): string {
  return randomUUID();
}

export { SESSION_COOKIE, cookieOptions, SESSION_DAYS };
