/**
 * BitRaiz
 *
 * Ponto de entrada da store de mensagens privadas.
 *
 * Instancia (com cache) o `PostgresMessagesStore` sobre o dialect Postgres.
 * Segue o mesmo padrao de `getIdentityStore` e `getAuthStore` em `lib/auth/index.ts`.
 *
 * Em testes, use `createMessagesStore(new MemoryDialect())` para evitar a
 * ligacao ao Postgres.
 */

import "server-only";

import type { Dialect } from "@/lib/db/dialect";
import { getPostgresDialect } from "@/lib/db/postgres";
import { PostgresMessagesStore } from "@/lib/messages/stores/postgres-messages";
import type { MessagesStore } from "@/lib/messages/store";

let cachedMessagesStore: Promise<MessagesStore> | null = null;

/**
 * Cria uma store de mensagens sobre qualquer dialect (Postgres ou Memoria).
 * Usado em testes e quando se quer injetar o dialect manualmente.
 */
export function createMessagesStore(db: Dialect): MessagesStore {
  return new PostgresMessagesStore(db);
}

/**
 * Devolve a store de mensagens (Postgres). `null` se nao houver base de dados
 * configurada (`COMMUNITY_DATABASE_URL` em falta).
 */
export async function getMessagesStore(): Promise<MessagesStore | null> {
  if (cachedMessagesStore) return cachedMessagesStore;

  cachedMessagesStore = (async () => {
    const db = await getPostgresDialect();
    return new PostgresMessagesStore(db);
  })();

  return cachedMessagesStore;
}

/** So para testes: esquece o store em cache. */
export function resetMessagesStore(): void {
  cachedMessagesStore = null;
}

/** Reexporta o tipo para uso em rotas e componentes. */
export type { MessagesStore } from "@/lib/messages/store";
