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
  hashSessionToken,
} from "@/lib/auth/tokens";
import type { AuthStore } from "@/lib/auth/store";
import type { FavouriteStore } from "@/lib/auth/favourites";
import type { ErasedAccount } from "@/lib/auth/store";
import type { AuthUser, StoredUser } from "@/lib/auth/types";
import { isSessionExpired, toAuthUser } from "@/lib/auth/types";
import type { IdentityStore } from "@/lib/auth/identity-store";
import { resolveAuthOrLink, completeLink } from "@/lib/auth/resolve";
import { authEnabled } from "@/lib/auth/client";
export { authEnabled };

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

let cachedIdentityStore: Promise<IdentityStore> | null = null;

export async function getIdentityStore(): Promise<IdentityStore> {
  if (!cachedIdentityStore) {
    cachedIdentityStore = (async () => {
      const [{ getPostgresDialect }, { PostgresIdentityStore }] =
        await Promise.all([
          import("@/lib/db/postgres"),
          import("@/lib/auth/stores/postgres-identity"),
        ]);
      return new PostgresIdentityStore(await getPostgresDialect());
    })().catch((error) => {
      cachedIdentityStore = null;
      throw error;
    });
  }
  return cachedIdentityStore;
}

/** Id do utilizador da sessão atual, ou `null`. Usado pela máquina de estados. */
export const currentUserId = cache(async (): Promise<string | null> => {
  if (!authEnabled()) return null;

  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const identityStore = await getIdentityStore();
    const session = await identityStore.findSession(hashSessionToken(token));
    if (!session || isSessionExpired(session)) return null;
    return session.userId;
  } catch {
    return null;
  }
});

/** O utilizador da sessão atual, ou `null`. Nunca lança. */
export const currentUser = cache(async (): Promise<AuthUser | null> => {
  if (!authEnabled()) return null;

  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const identityStore = await getIdentityStore();
    const hashed = hashSessionToken(token);
    const session = await identityStore.findSession(hashed);

    if (session && !isSessionExpired(session)) {
      const authStore = await getAuthStore();
      const user = await authStore.findUserById(session.userId);
      return user ? toAuthUser(user) : null;
    }

    const store = await getAuthStore();
    const legacySession = await store.findSession(token);
    if (!legacySession || isSessionExpired(legacySession)) return null;
    const user = await store.findUserById(legacySession.userId);
    return user ? toAuthUser(user) : null;
  } catch {
    // Base de dados em baixo não deve deitar a página abaixo: quem está a
    // ler um artigo continua a poder lê-lo, só não aparece como autenticado.
    return null;
  }
});

/**
 * Cria a sessão e devolve o token para a rota pôr na cookie.
 *
 * `upsertUser` devolve a conta canónica: se o `user` veio com um id de uma
 * resolução anterior (ou de uma tentativa que falhou), a sessão tem de seguir
 * para a conta real do provedor, não para o id pedido. Sem isto, um login
 * repetido podia criar uma sessão órfã apontada a um utilizador que não existe.
 */
export async function startSession(
  user: StoredUser,
  identityId?: string | null,
): Promise<string> {
  const authStore = await getAuthStore();
  const canonical = await authStore.upsertUser(user);

  // Só uma sessão ativa por utilizador: revoga as anteriores antes de criar
  // a nova. Senão cada login via GitHub (ou outro provedor) acumula uma
  // sessão nova e o utilizador vê várias sessões do mesmo provedor em /definicoes.
  const identityStore = await getIdentityStore();
  await identityStore.deleteSessionsForUser(canonical.id);

  const token = randomToken();
  const createdAt = new Date();
  const expiresAt = new Date(
    createdAt.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  );

  await identityStore.createSession(
    canonical.id,
    identityId ?? null,
    user.provider,
    hashSessionToken(token),
    expiresAt.toISOString(),
  );

  // Limpeza oportunista de sessões expiradas sem bloquear o login.
  void authStore.pruneExpiredSessions?.().catch(() => {});

  return token;
}

/** Termina a sessão do token. */
export async function endSession(token: string): Promise<void> {
  const identityStore = await getIdentityStore();
  await identityStore.deleteSession(hashSessionToken(token));
}

/** Só para testes. */
export function resetAuthStore(): void {
  cachedStore = null;
  cachedIdentityStore = null;
  cachedFavourites = null;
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
  const [{ getPostgresDialect }, { eraseAccount }, { storageClientFromEnv }] =
    await Promise.all([
      import("@/lib/db/postgres"),
      import("@/lib/auth/stores/postgres-account"),
      import("@/lib/media/storage-client"),
    ]);

  return eraseAccount(
    await getPostgresDialect(),
    userId,
    storageClientFromEnv(),
  );
}

/** Id para uma conta nova. `uuid` porque é o tipo da coluna desde a 0001. */
export function newUserId(): string {
  return randomUUID();
}

export { SESSION_COOKIE, cookieOptions, SESSION_DAYS };
export { resolveAuthOrLink, completeLink };
export type { IdentityStore };
