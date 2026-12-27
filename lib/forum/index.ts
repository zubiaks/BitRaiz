/**
 * BitRaiz
 *
 * Responsabilidade: fachada pública do módulo do fórum.
 */

import "server-only";

import { cache } from "react";
import { getPostgresDialect } from "@/lib/db/postgres";
import { PostgresForumStore } from "@/lib/forum/stores/postgres-store";
import {
  addForumReply as addLocalForumReply,
  anonymizeForumUser as anonymizeLocalForumUser,
  createForumThread as createLocalForumThread,
  deleteForumReplyByAuthor as deleteLocalForumReplyByAuthor,
  deleteForumThreadByAuthor as deleteLocalForumThreadByAuthor,
  editForumReply as editLocalForumReply,
  editForumThread as editLocalForumThread,
  getForumThreadByShortId as getLocalForumThreadByShortId,
  getForumThreadBySlug as getLocalForumThreadBySlug,
  hideForumReply as hideLocalForumReply,
  listForumReplies as listLocalForumReplies,
  listForumThreads as listLocalForumThreads,
  resetForumStoreForTests,
  restoreForumReply as restoreLocalForumReply,
  toggleForumThreadLocked as toggleLocalForumThreadLocked,
  toggleForumThreadResolved as toggleLocalForumThreadResolved,
  toggleForumThreadSolution as toggleLocalForumThreadSolution,
  setForumThreadSolution as setLocalForumThreadSolution,
  banUser as banLocalForumUser,
  unbanUser as unbanLocalForumUser,
  listBannedUsers as listLocalBannedUsers,
  type CreateForumThreadInput,
  type ListForumQuery,
  type ListRepliesQuery,
  type StoredForumThread,
} from "./store";
import {
  createMemoryNotificationsStore,
  resetForumNotificationsStoreForTests,
} from "./notifications-memory";
import { PostgresNotificationsStore } from "./notifications-postgres";
import type { ForumNotificationsStore } from "./notifications";
import { createMemoryThreadReadsStore } from "./reads-memory";
import { PostgresThreadReadsStore } from "./stores/postgres-reads";
import type { ForumReadsStore } from "./reads";
import type { ForumReply, ForumThread } from "./types";
import { mapForumThreadToSearchItem } from "@/lib/search-index";
import type { SearchableItem } from "@/lib/search";

export interface ForumStore {
  listThreads(query?: ListForumQuery): Promise<ForumThread[]>;
  getThreadBySlug(slug: string): Promise<ForumThread | null>;
  getThreadByShortId(shortId: number): Promise<ForumThread | null>;
  listReplies(
    threadId: string,
    query?: ListRepliesQuery,
  ): Promise<{
    replies: ForumReply[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }>;
  createThread(
    input: CreateForumThreadInput,
  ): Promise<{ ok: true; thread: ForumThread } | { ok: false; error: string }>;
  addReply(
    slug: string,
    input: { author?: unknown; authorId?: unknown; body: unknown },
  ): Promise<{ ok: true; thread: ForumThread } | { ok: false; error: string }>;
  toggleResolved(slug: string): Promise<StoredForumThread | null>;
  toggleLocked(slug: string): Promise<StoredForumThread | null>;
  toggleSolution(
    slug: string,
    replyId: string,
  ): Promise<StoredForumThread | null>;
  setSolution(
    slug: string,
    replyId: string | null,
  ): Promise<StoredForumThread | null>;
  hideReply(slug: string, replyId: string): Promise<StoredForumThread | null>;
  restoreReply(
    slug: string,
    replyId: string,
  ): Promise<StoredForumThread | null>;
  editThread(
    slug: string,
    input: { title?: unknown; body?: unknown },
  ): Promise<
    { ok: true; thread: StoredForumThread } | { ok: false; error: string }
  >;
  deleteThreadByAuthor(
    slug: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  editReply(
    slug: string,
    replyId: string,
    input: { body?: unknown },
  ): Promise<
    { ok: true; thread: StoredForumThread } | { ok: false; error: string }
  >;
  deleteReplyByAuthor(
    slug: string,
    replyId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  anonymizeForumUser(
    userId: string,
  ): Promise<{ threadsAnonymised: number; repliesAnonymised: number }>;
  banUser(
    userId: string,
    reason: string,
    moderatorId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  unbanUser(
    userId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  listBannedUsers(): Promise<
    Array<{
      id: string;
      handle: string;
      display_name: string;
      email: string;
      banned_at: string | null;
      banned_reason: string | null;
      banned_by: string | null;
    }>
  >;
}

const localForumStore: ForumStore = {
  listThreads: listLocalForumThreads,
  getThreadBySlug: getLocalForumThreadBySlug,
  getThreadByShortId: getLocalForumThreadByShortId,
  listReplies: listLocalForumReplies,
  createThread: createLocalForumThread,
  addReply: addLocalForumReply,
  toggleResolved: toggleLocalForumThreadResolved,
  toggleLocked: toggleLocalForumThreadLocked,
  toggleSolution: toggleLocalForumThreadSolution,
  setSolution: setLocalForumThreadSolution,
  hideReply: hideLocalForumReply,
  restoreReply: restoreLocalForumReply,
  editThread: editLocalForumThread,
  deleteThreadByAuthor: deleteLocalForumThreadByAuthor,
  editReply: editLocalForumReply,
  deleteReplyByAuthor: deleteLocalForumReplyByAuthor,
  anonymizeForumUser: anonymizeLocalForumUser,
  banUser: banLocalForumUser,
  unbanUser: unbanLocalForumUser,
  listBannedUsers: listLocalBannedUsers,
};

let cachedStorePromise: Promise<ForumStore> | null = null;

function getForumStore(): Promise<ForumStore> {
  if (cachedStorePromise) return cachedStorePromise;

  const databaseUrl = process.env.COMMUNITY_DATABASE_URL?.trim();
  if (!databaseUrl) {
    cachedStorePromise = Promise.resolve(localForumStore);
    return cachedStorePromise;
  }

  cachedStorePromise = getPostgresDialect().then(
    (dialect) => new PostgresForumStore(dialect) as ForumStore,
  );
  return cachedStorePromise as Promise<ForumStore>;
}

export const getForumThreads = cache(async (query: ListForumQuery = {}) => {
  const store = await getForumStore();
  return store.listThreads(query);
});

export const getForumThread = cache(async (slug: string) => {
  const store = await getForumStore();
  return store.getThreadBySlug(slug);
});

export const getForumSearchItems = cache(
  async (): Promise<SearchableItem[]> => {
    const store = await getForumStore();
    const threads = await store.listThreads();
    return threads.map(mapForumThreadToSearchItem);
  },
);

export async function createForumThread(input: CreateForumThreadInput) {
  const store = await getForumStore();
  return store.createThread(input);
}

export async function addForumReply(
  slug: string,
  input: { author?: unknown; authorId?: unknown; body: unknown },
) {
  const store = await getForumStore();
  return store.addReply(slug, input);
}

export async function toggleForumThreadResolved(slug: string) {
  const store = await getForumStore();
  return store.toggleResolved(slug);
}

export async function toggleForumThreadLocked(slug: string) {
  const store = await getForumStore();
  return store.toggleLocked(slug);
}

export async function hideForumReply(slug: string, replyId: string) {
  const store = await getForumStore();
  return store.hideReply(slug, replyId);
}

export async function restoreForumReply(slug: string, replyId: string) {
  const store = await getForumStore();
  return store.restoreReply(slug, replyId);
}

export async function editForumThread(
  slug: string,
  input: { title?: unknown; body?: unknown },
) {
  const store = await getForumStore();
  return store.editThread(slug, input);
}

export async function deleteForumThreadByAuthor(slug: string) {
  const store = await getForumStore();
  return store.deleteThreadByAuthor(slug);
}

export async function editForumReply(
  slug: string,
  replyId: string,
  input: { body?: unknown },
) {
  const store = await getForumStore();
  return store.editReply(slug, replyId, input);
}

export async function deleteForumReplyByAuthor(slug: string, replyId: string) {
  const store = await getForumStore();
  return store.deleteReplyByAuthor(slug, replyId);
}

export async function getThreadByShortId(shortId: number) {
  const store = await getForumStore();
  return store.getThreadByShortId(shortId);
}

export async function listThreadReplies(
  threadId: string,
  query?: ListRepliesQuery,
) {
  const store = await getForumStore();
  return store.listReplies(threadId, query);
}

export async function toggleForumThreadSolution(slug: string, replyId: string) {
  const store = await getForumStore();
  return store.toggleSolution(slug, replyId);
}

export async function setForumThreadSolution(
  slug: string,
  replyId: string | null,
) {
  const store = await getForumStore();
  return store.setSolution(slug, replyId);
}

export async function banForumUser(
  userId: string,
  reason: string,
  moderatorId: string,
) {
  const store = await getForumStore();
  return store.banUser(userId, reason, moderatorId);
}

export async function unbanForumUser(userId: string) {
  const store = await getForumStore();
  return store.unbanUser(userId);
}

export async function getBannedUsers() {
  const store = await getForumStore();
  return store.listBannedUsers();
}

export async function anonymizeForumUser(userId: string) {
  const store = await getForumStore();
  return store.anonymizeForumUser(userId);
}

export { resetForumStoreForTests, resetForumNotificationsStoreForTests };
let cachedNotificationsStorePromise: Promise<ForumNotificationsStore> | null =
  null;

function getForumNotificationsStore(): Promise<ForumNotificationsStore> {
  if (cachedNotificationsStorePromise) return cachedNotificationsStorePromise;

  const databaseUrl = process.env.COMMUNITY_DATABASE_URL?.trim();
  if (!databaseUrl) {
    cachedNotificationsStorePromise = Promise.resolve(
      createMemoryNotificationsStore(),
    );
    return cachedNotificationsStorePromise;
  }

  cachedNotificationsStorePromise = getPostgresDialect().then(
    (dialect) => new PostgresNotificationsStore(dialect),
  );
  return cachedNotificationsStorePromise;
}

export async function getForumNotifications() {
  return getForumNotificationsStore();
}

let cachedThreadReadsStorePromise: Promise<ForumReadsStore> | null = null;

function getForumThreadReadsStore(): Promise<ForumReadsStore> {
  if (cachedThreadReadsStorePromise) return cachedThreadReadsStorePromise;

  const databaseUrl = process.env.COMMUNITY_DATABASE_URL?.trim();
  if (!databaseUrl) {
    cachedThreadReadsStorePromise = Promise.resolve(
      createMemoryThreadReadsStore(),
    );
    return cachedThreadReadsStorePromise;
  }

  cachedThreadReadsStorePromise = getPostgresDialect().then(
    (dialect) => new PostgresThreadReadsStore(dialect),
  );
  return cachedThreadReadsStorePromise;
}

export async function getForumThreadReads() {
  return getForumThreadReadsStore();
}
