import { randomUUID } from "node:crypto";
import type { Dialect, QueryResult, SqlValue } from "@/lib/db/dialect";
import type { ForumStore } from "@/lib/forum/index";
import type { CreateForumThreadInput, ListForumQuery } from "@/lib/forum/store";
import {
  FORUM_LIMITS,
  type ForumCategory,
  type ForumReply,
  type ForumThread,
  isForumCategory,
  slugifyForumTitle,
} from "@/lib/forum/types";

type DbRow = Record<string, unknown>;

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNullableString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function asBoolean(value: unknown): boolean {
  return Boolean(value);
}

function toIso(value: unknown): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? new Date(0).toISOString()
      : value.toISOString();
  }
  if (typeof value === "string" && value.length > 0) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return new Date(0).toISOString();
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

function safeLabHref(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return undefined;
  return trimmed.slice(0, 180);
}

function parseTagsColumn(raw: unknown): string[] {
  if (Array.isArray(raw)) return normaliseTags(raw);
  if (typeof raw === "string") {
    try {
      return normaliseTags(JSON.parse(raw));
    } catch {
      return [];
    }
  }
  return [];
}

function mapReplyRow(row: DbRow): ForumReply {
  return {
    id: asString(row.id),
    author: asString(row.author, "Aluno CET"),
    body: asString(row.body),
    createdAt: toIso(row.created_at),
  };
}

function mapThreadRow(row: DbRow, replies: ForumReply[]): ForumThread {
  const rawCategory = asString(row.category);
  const category: ForumCategory = isForumCategory(rawCategory)
    ? rawCategory
    : "duvidas";

  return {
    id: asString(row.id),
    slug: asString(row.slug),
    category,
    title: asString(row.title),
    body: asString(row.body),
    author: asString(row.author, "Aluno CET"),
    tags: parseTagsColumn(row.tags),
    labHref: asNullableString(row.lab_href),
    resolved: asBoolean(row.resolved),
    createdAt: toIso(row.created_at),
    replies,
  };
}

async function fetchThreadBySlug(
  db: Dialect,
  slug: string,
): Promise<ForumThread | null> {
  const { rows }: QueryResult = await db.query(
    `select id, slug, category, title, body, author, tags, lab_href, resolved, created_at
       from forum_threads
       where slug = $1
       limit 1`,
    [slug],
  );
  const row = rows[0];
  if (!row) return null;

  const threadId = asString(row.id);
  const replyRes: QueryResult = await db.query(
    `select id, thread_id, author, body, created_at
       from forum_replies
       where thread_id = $1
       order by created_at asc`,
    [threadId],
  );

  return mapThreadRow(row, replyRes.rows.map(mapReplyRow));
}

export class PostgresForumStore implements ForumStore {
  constructor(private readonly db: Dialect) {}

  async listThreads(query: ListForumQuery = {}): Promise<ForumThread[]> {
    const conditions: string[] = [];
    const params: SqlValue[] = [];

    if (query.category && isForumCategory(query.category)) {
      params.push(query.category);
      conditions.push(`category = $${params.length}`);
    }
    if (query.onlyOpen) {
      conditions.push(`resolved = false`);
    }

    const where =
      conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
    const { rows }: QueryResult = await this.db.query(
      `select id, slug, category, title, body, author, tags, lab_href, resolved, created_at
         from forum_threads
         ${where}
         order by created_at desc`,
      params,
    );

    if (rows.length === 0) return [];

    const ids = rows.map((r) => asString(r.id)).filter((id) => id.length > 0);
    const replyRes: QueryResult =
      ids.length > 0
        ? await this.db.query(
            `select id, thread_id, author, body, created_at
               from forum_replies
               where thread_id in (${ids.map((_, i) => `$${i + 1}`).join(", ")})
               order by created_at asc`,
            ids,
          )
        : { rows: [], rowCount: 0 };

    const repliesByThread = new Map<string, ForumReply[]>();
    for (const r of replyRes.rows) {
      const threadId = asString(r.thread_id);
      const list = repliesByThread.get(threadId) ?? [];
      list.push(mapReplyRow(r));
      repliesByThread.set(threadId, list);
    }

    const q = (query.q ?? "").trim().toLocaleLowerCase("pt-PT");
    const threads = rows.map((row) =>
      mapThreadRow(row, repliesByThread.get(asString(row.id)) ?? []),
    );

    if (!q) return threads;

    return threads.filter((thread) => {
      const haystack = [
        thread.title,
        thread.body,
        thread.author,
        thread.category,
        ...(thread.tags ?? []),
        ...thread.replies.map((r) => r.body),
      ]
        .join(" ")
        .toLocaleLowerCase("pt-PT");

      return haystack.includes(q);
    });
  }

  async getThreadBySlug(slug: string): Promise<ForumThread | null> {
    return fetchThreadBySlug(this.db, slug);
  }

  async createThread(
    input: CreateForumThreadInput,
  ): Promise<{ ok: true; thread: ForumThread } | { ok: false; error: string }> {
    const title = normaliseText(input.title, FORUM_LIMITS.titleMax);
    const body = normaliseText(input.body, FORUM_LIMITS.bodyMax);
    const category: ForumCategory = isForumCategory(input.category)
      ? input.category
      : "duvidas";
    const author =
      normaliseText(input.author, FORUM_LIMITS.authorMax) || "Aluno CET";

    if (title.length < FORUM_LIMITS.titleMin) {
      return { ok: false, error: "O título deve ter pelo menos 5 caracteres." };
    }
    if (body.length < FORUM_LIMITS.bodyMin) {
      return {
        ok: false,
        error: "A descrição deve ter pelo menos 10 caracteres.",
      };
    }

    const baseSlug = slugifyForumTitle(title);
    const existing = await this.db.query(
      `select slug from forum_threads where slug = $1 limit 1`,
      [baseSlug],
    );
    const suffix =
      existing.rows.length > 0 ? `-${Date.now().toString(36).slice(-4)}` : "";

    const id = `thread-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
    const slug = `${baseSlug}${suffix}`;
    const tags = normaliseTags(input.tags);
    const labHref = safeLabHref(input.labHref) ?? null;
    const now = new Date().toISOString();

    const { rows } = await this.db.query(
      `insert into forum_threads (
         id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at, updated_at
       ) values ($1, $2, $3, $4, $5, $6, null, $7::jsonb, $8, false, $9, $9)
       returning id, slug, category, title, body, author, tags, lab_href, resolved, created_at`,
      [
        id,
        slug,
        category,
        title,
        body,
        author,
        JSON.stringify(tags),
        labHref,
        now,
      ],
    );

    const row = rows[0];
    if (!row) {
      return { ok: false, error: "Falha ao criar o tópico." };
    }

    return {
      ok: true,
      thread: mapThreadRow(row, []),
    };
  }

  async addReply(
    slug: string,
    input: { author?: unknown; body: unknown },
  ): Promise<{ ok: true; thread: ForumThread } | { ok: false; error: string }> {
    const body = normaliseText(input.body, FORUM_LIMITS.bodyMax);
    const author =
      normaliseText(input.author, FORUM_LIMITS.authorMax) || "Aluno CET";

    if (body.length < 2) {
      return { ok: false, error: "A resposta está vazia." };
    }

    return this.db.transaction(async (tx) => {
      const threadRes = await tx.query(
        `select id from forum_threads where slug = $1 limit 1`,
        [slug],
      );
      const thread = threadRes.rows[0];
      if (!thread) {
        return { ok: false, error: "Tópico não encontrado." };
      }

      const threadId = asString(thread.id);
      const replyId = `reply-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
      const now = new Date().toISOString();

      await tx.query(
        `insert into forum_replies (id, thread_id, author, author_id, body, created_at)
         values ($1, $2, $3, null, $4, $5)`,
        [replyId, threadId, author, body, now],
      );
      await tx.query(`update forum_threads set updated_at = $1 where id = $2`, [
        now,
        threadId,
      ]);

      const updated = await fetchThreadBySlug(tx, slug);
      if (!updated) {
        return { ok: false, error: "Tópico não encontrado." };
      }
      return { ok: true, thread: updated };
    });
  }

  async toggleResolved(slug: string): Promise<ForumThread | null> {
    return this.db.transaction(async (tx) => {
      const now = new Date().toISOString();
      const res = await tx.query(
        `update forum_threads
            set resolved = not resolved, updated_at = $1
          where slug = $2
          returning id`,
        [now, slug],
      );
      if (res.rows.length === 0) return null;
      return fetchThreadBySlug(tx, slug);
    });
  }
}
