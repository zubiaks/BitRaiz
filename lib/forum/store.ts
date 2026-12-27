/**
 * BitRaiz
 *
 * Responsabilidade: persistência em ficheiro (com fallback em memória) para
 * tópicos e respostas do fórum.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { getPostgresDialect } from "@/lib/db/postgres";
import {
  FORUM_LIMITS,
  type ForumCategory,
  type ForumReply,
  type ForumThread,
  isForumCategory,
  SEED_FORUM_THREADS,
  slugifyForumTitle,
} from "./types";

const DATA_FILE = resolve(process.cwd(), ".data", "forum-threads.json");
let memoryFallback: ForumThread[] | null = null;

export const FORUM_VIBES = [
  "chat",
  "find",
  "tip",
  "challenge",
  "retro",
] as const;

export type ForumVibe = (typeof FORUM_VIBES)[number];

export type StoredForumThread = ForumThread & {
  vibe?: ForumVibe;
  nodeId?: string;
  pinned?: boolean;
  locked?: boolean;
};

function cloneSeeds(): StoredForumThread[] {
  return SEED_FORUM_THREADS.map((thread) => ({
    ...thread,
    tags: thread.tags ? [...thread.tags] : [],
    replies: thread.replies.map((reply) => ({ ...reply })),
    vibe: "chat",
    pinned: false,
    locked: false,
  }));
}

function normaliseText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function normaliseTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") continue;
    const tag = item.trim().slice(0, FORUM_LIMITS.tagMaxLength);
    if (!tag) continue;
    const key = tag.toLocaleLowerCase("pt-PT");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= FORUM_LIMITS.tagsMax) break;
  }

  return out;
}

function normaliseVibe(raw: unknown): ForumVibe {
  if (
    typeof raw === "string" &&
    (FORUM_VIBES as readonly string[]).includes(raw)
  ) {
    return raw as ForumVibe;
  }
  return "chat";
}

function normaliseNodeId(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed ? trimmed.slice(0, 80) : undefined;
}

function safeLabHref(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return undefined;
  return trimmed.slice(0, 180);
}

async function readAllThreads(): Promise<StoredForumThread[]> {
  if (memoryFallback) {
    return memoryFallback as StoredForumThread[];
  }

  try {
    const raw = await readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      memoryFallback = parsed as StoredForumThread[];
      return memoryFallback as StoredForumThread[];
    }
  } catch {
    // Primeira execução ou ambiente sem ficheiro: semeia em memória.
  }

  memoryFallback = cloneSeeds();
  return memoryFallback as StoredForumThread[];
}

async function writeAllThreads(threads: StoredForumThread[]): Promise<void> {
  memoryFallback = threads;
  try {
    await mkdir(dirname(DATA_FILE), { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(threads, null, 2), "utf8");
  } catch {
    // Em ambientes read-only (ex.: serverless sem volume), mantém em memória.
  }
}

export type ListForumQuery = {
  category?: string;
  prefix?: string;
  q?: string;
  onlyOpen?: boolean;
};

export async function listForumThreads(
  query: ListForumQuery = {},
): Promise<StoredForumThread[]> {
  const threads = await readAllThreads();
  const q = (query.q ?? "").trim().toLocaleLowerCase("pt-PT");

  return threads
    .filter((thread) => {
      if (query.category && isForumCategory(query.category)) {
        if (thread.category !== query.category) return false;
      }
      if (query.prefix && thread.prefixId !== query.prefix) return false;
      if (query.onlyOpen && thread.resolved) return false;
      if (!q) return true;

      const haystack = [
        thread.title,
        thread.body,
        thread.author,
        thread.category,
        thread.vibe ?? "",
        ...(thread.tags ?? []),
        ...thread.replies.map((r) => r.body),
      ]
        .join(" ")
        .toLocaleLowerCase("pt-PT");

      return haystack.includes(q);
    })
    .sort((a, b) => {
      const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinDiff !== 0) return pinDiff;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export async function getForumThreadBySlug(
  slug: string,
): Promise<StoredForumThread | null> {
  const threads = await readAllThreads();
  return threads.find((thread) => thread.slug === slug) ?? null;
}

export type CreateForumThreadInput = {
  title: unknown;
  body: unknown;
  category: unknown;
  author?: unknown;
  authorId?: unknown;
  tags?: unknown;
  labHref?: unknown;
  linkedLabSlug?: unknown;
  vibe?: unknown;
  nodeId?: unknown;
  pinned?: unknown;
  locked?: unknown;
  categoryId?: unknown;
  prefixId?: unknown;
};

export async function createForumThread(
  input: CreateForumThreadInput,
): Promise<
  { ok: true; thread: StoredForumThread } | { ok: false; error: string }
> {
  const title = normaliseText(input.title, FORUM_LIMITS.titleMax);
  const body = normaliseText(input.body, FORUM_LIMITS.bodyMax);
  const category: ForumCategory = isForumCategory(input.category)
    ? input.category
    : "ajuda";
  const author =
    normaliseText(input.author, FORUM_LIMITS.authorMax) || "Membro";
  const authorId =
    typeof input.authorId === "string" && input.authorId.length > 0
      ? input.authorId
      : null;

  if (title.length < FORUM_LIMITS.titleMin) {
    return { ok: false, error: "O título deve ter pelo menos 5 caracteres." };
  }
  if (body.length < FORUM_LIMITS.bodyMin) {
    return {
      ok: false,
      error: "A descrição deve ter pelo menos 10 caracteres.",
    };
  }

  const threads = await readAllThreads();
  const baseSlug = slugifyForumTitle(title);
  const slugTaken = threads.some((t) => t.slug === baseSlug);
  const suffix = slugTaken ? `-${Date.now().toString(36).slice(-4)}` : "";

  const maxShortId =
    threads.reduce(
      (max, t) => (t.shortId != null && t.shortId > max ? t.shortId : max),
      0,
    ) + 1;

  const thread: StoredForumThread = {
    id: `thread-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    slug: `${baseSlug}${suffix}`,
    shortId: maxShortId,
    category,
    title,
    body,
    author,
    authorId,
    tags: normaliseTags(input.tags),
    labHref: safeLabHref(input.labHref),
    vibe: normaliseVibe(input.vibe),
    nodeId: normaliseNodeId(input.nodeId),
    pinned: input.pinned === true,
    locked: input.locked === true,
    prefixId: typeof input.prefixId === "string" ? input.prefixId : null,
    resolved: false,
    createdAt: new Date().toISOString(),
    replies: [],
  };

  await writeAllThreads([thread, ...threads]);
  return { ok: true, thread };
}

export async function addForumReply(
  slug: string,
  input: { author?: unknown; authorId?: unknown; body: unknown },
): Promise<
  { ok: true; thread: StoredForumThread } | { ok: false; error: string }
> {
  const body = normaliseText(input.body, FORUM_LIMITS.bodyMax);
  const author =
    normaliseText(input.author, FORUM_LIMITS.authorMax) || "Membro";
  const authorId =
    typeof input.authorId === "string" && input.authorId.length > 0
      ? input.authorId
      : null;

  if (body.length < 2) {
    return { ok: false, error: "A resposta está vazia." };
  }

  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) {
    return { ok: false, error: "Tópico não encontrado." };
  }

  if (threads[index].locked) {
    return { ok: false, error: "Este tópico está bloqueado para respostas." };
  }

  const reply: ForumReply = {
    id: `reply-${Date.now().toString(36)}`,
    author,
    authorId,
    body,
    createdAt: new Date().toISOString(),
  };

  const updated: StoredForumThread = {
    ...threads[index],
    replies: [...threads[index].replies, reply],
  };

  const next = [...threads];
  next[index] = updated;
  await writeAllThreads(next);
  return { ok: true, thread: updated };
}

export async function toggleForumThreadResolved(
  slug: string,
): Promise<StoredForumThread | null> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) return null;

  const updated: StoredForumThread = {
    ...threads[index],
    resolved: !threads[index].resolved,
  };

  const next = [...threads];
  next[index] = updated;
  await writeAllThreads(next);
  return updated;
}

export async function toggleForumThreadLocked(
  slug: string,
): Promise<StoredForumThread | null> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) return null;

  const updated: StoredForumThread = {
    ...threads[index],
    locked: !threads[index].locked,
  };

  const next = [...threads];
  next[index] = updated;
  await writeAllThreads(next);
  return updated;
}

export async function getForumThreadByShortId(
  shortId: number,
): Promise<StoredForumThread | null> {
  const threads = await readAllThreads();
  return threads.find((thread) => thread.shortId === shortId) ?? null;
}

export type ListRepliesQuery = {
  page?: number;
  pageSize?: number;
};

export async function listForumReplies(
  threadId: string,
  query: ListRepliesQuery = {},
): Promise<{
  replies: ForumReply[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const threads = await readAllThreads();
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) {
    return { replies: [], total: 0, page: 1, pageSize: 20, totalPages: 0 };
  }

  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.max(1, query.pageSize ?? 20);
  const total = thread.replies.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const replies = thread.replies.slice(start, start + pageSize);

  return { replies, total, page, pageSize, totalPages };
}

export async function toggleForumThreadSolution(
  slug: string,
  replyId: string,
): Promise<StoredForumThread | null> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) return null;

  const thread = threads[index];
  const replyExists = thread.replies.some((r) => r.id === replyId);
  if (!replyExists) return null;

  const nextSolutionId = thread.solutionReplyId === replyId ? null : replyId;

  const updated: StoredForumThread = {
    ...thread,
    solutionReplyId: nextSolutionId,
    resolved: nextSolutionId !== null,
  };

  const next = [...threads];
  next[index] = updated;
  await writeAllThreads(next);
  return updated;
}

export async function setForumThreadSolution(
  slug: string,
  replyId: string | null,
): Promise<StoredForumThread | null> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) return null;

  const thread = threads[index];
  if (replyId !== null) {
    const replyExists = thread.replies.some((r) => r.id === replyId);
    if (!replyExists) return null;
  }

  const updated: StoredForumThread = {
    ...thread,
    solutionReplyId: replyId,
    resolved: replyId !== null,
  };

  const next = [...threads];
  next[index] = updated;
  await writeAllThreads(next);
  return updated;
}

export async function deleteForumThreadByAuthor(
  slug: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) {
    return { ok: false, error: "Tópico não encontrado." };
  }

  const thread = threads[index];
  // Não permite apagar se existirem respostas de outros utilizadores.
  const hasOtherReplies = thread.replies.some(
    (r) => r.authorId && r.authorId !== thread.authorId,
  );
  if (hasOtherReplies) {
    return {
      ok: false,
      error:
        "Não é possível apagar este tópico porque já tem respostas de outros utilizadores.",
    };
  }

  const next: StoredForumThread = {
    ...threads[index],
    deletedByAuthorAt: new Date().toISOString(),
    body: "",
  };

  const nextThreads = [...threads];
  nextThreads[index] = next;
  await writeAllThreads(nextThreads);
  return { ok: true };
}

export async function editForumThread(
  slug: string,
  input: { title?: unknown; body?: unknown },
): Promise<
  { ok: true; thread: StoredForumThread } | { ok: false; error: string }
> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) {
    return { ok: false, error: "Tópico não encontrado." };
  }

  const thread = threads[index];

  const nextTitle =
    typeof input.title === "string" && input.title.trim().length > 0
      ? input.title.trim().slice(0, FORUM_LIMITS.titleMax)
      : null;
  const nextBody =
    typeof input.body === "string" && input.body.trim().length > 0
      ? input.body.trim().slice(0, FORUM_LIMITS.bodyMax)
      : null;

  if (nextTitle == null && nextBody == null) {
    return { ok: false, error: "Não há nada para alterar." };
  }

  const next: StoredForumThread = {
    ...thread,
    title: nextTitle ?? thread.title,
    body: nextBody ?? thread.body,
    editedAt: new Date().toISOString(),
  };

  const nextThreads = [...threads];
  nextThreads[index] = next;
  await writeAllThreads(nextThreads);
  return { ok: true, thread: next };
}

export async function editForumReply(
  slug: string,
  replyId: string,
  input: { body?: unknown },
): Promise<
  { ok: true; thread: StoredForumThread } | { ok: false; error: string }
> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) {
    return { ok: false, error: "Tópico não encontrado." };
  }

  const replyIndex = threads[index].replies.findIndex((r) => r.id === replyId);
  if (replyIndex === -1) {
    return { ok: false, error: "Resposta não encontrada." };
  }

  const nextBody =
    typeof input.body === "string" && input.body.trim().length > 0
      ? input.body.trim().slice(0, FORUM_LIMITS.bodyMax)
      : null;

  if (nextBody == null) {
    return { ok: false, error: "Não há nada para alterar." };
  }

  const nextReplies = [...threads[index].replies];
  nextReplies[replyIndex] = {
    ...nextReplies[replyIndex],
    body: nextBody,
    editedAt: new Date().toISOString(),
  };

  const next: StoredForumThread = {
    ...threads[index],
    replies: nextReplies,
  };

  const nextThreads = [...threads];
  nextThreads[index] = next;
  await writeAllThreads(nextThreads);
  return { ok: true, thread: next };
}

export async function deleteForumReplyByAuthor(
  slug: string,
  replyId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) {
    return { ok: false, error: "Tópico não encontrado." };
  }

  const replyIndex = threads[index].replies.findIndex((r) => r.id === replyId);
  if (replyIndex === -1) {
    return { ok: false, error: "Resposta não encontrada." };
  }

  const nextReplies = [...threads[index].replies];
  nextReplies[replyIndex] = {
    ...nextReplies[replyIndex],
    body: "",
    deletedByAuthorAt: new Date().toISOString(),
  };

  const next: StoredForumThread = {
    ...threads[index],
    replies: nextReplies,
  };

  const nextThreads = [...threads];
  nextThreads[index] = next;
  await writeAllThreads(nextThreads);
  return { ok: true };
}

export async function anonymizeForumUser(
  userId: string,
): Promise<{ threadsAnonymised: number; repliesAnonymised: number }> {
  const threads = await readAllThreads();
  let threadsAnonymised = 0;
  let repliesAnonymised = 0;

  const next = threads.map((thread) => {
    let changed = false;
    let nextThread = thread;

    if (thread.authorId === userId) {
      nextThread = {
        ...nextThread,
        author: "[Utilizador Eliminado]",
        authorId: null,
      };
      changed = true;
      threadsAnonymised += 1;
    }

    const nextReplies = nextThread.replies.map((reply) => {
      if (reply.authorId === userId) {
        repliesAnonymised += 1;
        return {
          ...reply,
          author: "[Utilizador Eliminado]",
          authorId: null,
        };
      }
      return reply;
    });

    if (nextReplies !== nextThread.replies) {
      nextThread = { ...nextThread, replies: nextReplies };
      changed = true;
    }

    return changed ? nextThread : thread;
  });

  await writeAllThreads(next);
  return { threadsAnonymised, repliesAnonymised };
}

export async function hideForumReply(
  slug: string,
  replyId: string,
): Promise<StoredForumThread | null> {
  return toggleForumReplyHidden(slug, replyId, true);
}

export async function restoreForumReply(
  slug: string,
  replyId: string,
): Promise<StoredForumThread | null> {
  return toggleForumReplyHidden(slug, replyId, false);
}

async function toggleForumReplyHidden(
  slug: string,
  replyId: string,
  hidden: boolean,
): Promise<StoredForumThread | null> {
  const threads = await readAllThreads();
  const index = threads.findIndex((t) => t.slug === slug);
  if (index === -1) return null;

  const replyIndex = threads[index].replies.findIndex((r) => r.id === replyId);
  if (replyIndex === -1) return null;

  const updatedReplies = [...threads[index].replies];
  updatedReplies[replyIndex] = {
    ...updatedReplies[replyIndex],
    hidden,
  };

  const updated: StoredForumThread = {
    ...threads[index],
    replies: updatedReplies,
  };

  const next = [...threads];
  next[index] = updated;
  await writeAllThreads(next);
  return updated;
}

export function resetForumStoreForTests(): void {
  memoryFallback = null;
}

export async function banUser(
  userId: string,
  reason: string,
  moderatorId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const dialect = await getPostgresDialect();
  try {
    await dialect.query(
      `update users set banned_at = now(), banned_reason = $2, banned_by = $3 where id = $1`,
      [userId, reason, moderatorId],
    );
    return { ok: true };
  } catch {
    return { ok: false, error: "Não foi possível banir o utilizador." };
  }
}

export async function unbanUser(
  userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const dialect = await getPostgresDialect();
  try {
    await dialect.query(
      `update users set banned_at = null, banned_reason = null, banned_by = null where id = $1`,
      [userId],
    );
    return { ok: true };
  } catch {
    return { ok: false, error: "Não foi possível desbanir o utilizador." };
  }
}

export async function listBannedUsers(): Promise<
  Array<{
    id: string;
    handle: string;
    display_name: string;
    email: string;
    banned_at: string | null;
    banned_reason: string | null;
    banned_by: string | null;
  }>
> {
  const dialect = await getPostgresDialect();
  const res = await dialect.query(`
    select id, handle, display_name, email, banned_at, banned_reason, banned_by
    from users
    where banned_at is not null
    order by banned_at desc
  `);
  return res.rows as Array<{
    id: string;
    handle: string;
    display_name: string;
    email: string;
    banned_at: string | null;
    banned_reason: string | null;
    banned_by: string | null;
  }>;
}
