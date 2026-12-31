import { randomUUID } from "node:crypto";
import type { Dialect, QueryResult, SqlValue } from "@/lib/db/dialect";
import type { ForumStore } from "@/lib/forum/index";
import {
  FORUM_VIBES,
  type CreateForumThreadInput,
  type ForumVibe,
  type ListForumQuery,
  type StoredForumThread,
} from "@/lib/forum/store";
import {
  FORUM_LIMITS,
  type ForumCategory,
  type ForumReply,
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

function toIsoOrNull(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === "string" && value.length > 0) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  }
  return null;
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
    author: asString(row.author, "Membro"),
    authorId: asNullableString(row.author_id) ?? null,
    body: asString(row.body),
    createdAt: toIso(row.created_at),
    hidden: asBoolean(row.hidden),
    editedAt: toIsoOrNull(row.edited_at),
    deletedByAuthorAt: toIsoOrNull(row.deleted_by_author_at),
  };
}

function mapThreadRow(
  row: DbRow,
  replies: ForumReply[],
  metaOverride?: {
    vibe?: ForumVibe;
    nodeId?: string;
    pinned?: boolean;
    locked?: boolean;
  },
): StoredForumThread {
  const rawCategory = asString(row.category);
  const category: ForumCategory = isForumCategory(rawCategory)
    ? rawCategory
    : "ajuda";

  const rowVibe = asNullableString(row.vibe);
  const vibe = rowVibe
    ? normaliseVibe(rowVibe)
    : (metaOverride?.vibe ?? "chat");
  const nodeId = asNullableString(row.node_id) ?? metaOverride?.nodeId;
  const pinned =
    typeof row.pinned === "boolean"
      ? row.pinned
      : (metaOverride?.pinned ?? false);
  const locked =
    typeof row.locked === "boolean"
      ? row.locked
      : (metaOverride?.locked ?? false);
  const shortId = typeof row.short_id === "number" ? row.short_id : undefined;
  const solutionReplyId = asNullableString(row.solution_reply_id);
  const prefixId = asNullableString(row.prefix_id);

  return {
    id: asString(row.id),
    slug: asString(row.slug),
    ...(shortId !== undefined ? { shortId } : {}),
    category,
    title: asString(row.title),
    body: asString(row.body),
    author: asString(row.author, "Membro"),
    authorId: asNullableString(row.author_id) ?? null,
    tags: parseTagsColumn(row.tags),
    labHref: asNullableString(row.lab_href),
    linkedLabSlug: asNullableString(row.linked_lab_slug) ?? null,
    resolved: asBoolean(row.resolved),
    ...(solutionReplyId !== undefined ? { solutionReplyId } : {}),
    createdAt: toIso(row.created_at),
    editedAt: toIsoOrNull(row.edited_at),
    deletedByAuthorAt: toIsoOrNull(row.deleted_by_author_at),
    replies,
    vibe,
    ...(nodeId ? { nodeId } : {}),
    pinned,
    locked,
    prefixId,
  };
}

export class PostgresForumStore implements ForumStore {
  private supportsExtendedCols: boolean | null = null;
  private readonly metaByThreadId = new Map<
    string,
    { vibe: ForumVibe; nodeId?: string; pinned: boolean; locked: boolean }
  >();

  constructor(private readonly db: Dialect) {}

  private async hasExtendedColumns(): Promise<boolean> {
    if (this.supportsExtendedCols !== null) return this.supportsExtendedCols;
    try {
      await this.db.query(
        `select edited_at, deleted_by_author_at, vibe, node_id, pinned, locked, short_id, solution_reply_id, prefix_id from forum_threads limit 0`,
      );
      this.supportsExtendedCols = true;
    } catch {
      this.supportsExtendedCols = false;
    }
    return this.supportsExtendedCols;
  }

  private async fetchThreadBySlug(
    db: Dialect,
    slug: string,
  ): Promise<StoredForumThread | null> {
    const ext = await this.hasExtendedColumns();
    const selectCols = ext
      ? "id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at, edited_at, deleted_by_author_at, vibe, node_id, pinned, locked, short_id, solution_reply_id, prefix_id"
      : "id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at";

    const { rows }: QueryResult = await db.query(
      `select ${selectCols}
         from forum_threads
         where slug = $1
         limit 1`,
      [slug],
    );
    const row = rows[0];
    if (!row) return null;

    const threadId = asString(row.id);
    const replyRes: QueryResult = await db.query(
      `select id, thread_id, author_id, author, body, created_at
         from forum_replies
         where thread_id = $1
         order by created_at asc`,
      [threadId],
    );

    return mapThreadRow(
      row,
      replyRes.rows.map(mapReplyRow),
      this.metaByThreadId.get(threadId),
    );
  }

  async listThreads(query: ListForumQuery = {}): Promise<StoredForumThread[]> {
    const ext = await this.hasExtendedColumns();
    const conditions: string[] = [];
    const params: SqlValue[] = [];

    if (query.category && isForumCategory(query.category)) {
      params.push(query.category);
      conditions.push(`category = $${params.length}`);
    }
    if (query.onlyOpen) {
      conditions.push(`resolved = false`);
    }
    if (query.prefix && ext) {
      params.push(query.prefix);
      conditions.push(`prefix_id = $${params.length}`);
    }

    const where =
      conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
    const selectCols = ext
      ? "id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at, edited_at, deleted_by_author_at, vibe, node_id, pinned, locked, short_id, solution_reply_id, prefix_id"
      : "id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at";

    const { rows }: QueryResult = await this.db.query(
      `select ${selectCols}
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
            `select id, thread_id, author_id, author, body, created_at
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
    const threads = rows.map((row) => {
      const id = asString(row.id);
      const mapped = mapThreadRow(
        row,
        repliesByThread.get(id) ?? [],
        this.metaByThreadId.get(id),
      );
      return mapped;
    });

    const filtered = q
      ? threads.filter((thread) => {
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
      : threads;

    return filtered.sort((a, b) => {
      const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinDiff !== 0) return pinDiff;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  async getThreadBySlug(slug: string): Promise<StoredForumThread | null> {
    return this.fetchThreadBySlug(this.db, slug);
  }

  async createThread(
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
    const vibe = normaliseVibe(input.vibe);
    const nodeId = normaliseNodeId(input.nodeId);
    const pinned = input.pinned === true;
    const locked = input.locked === true;
    const now = new Date().toISOString();
    const categoryId =
      typeof input.categoryId === "string" && input.categoryId
        ? String(input.categoryId)
        : null;
    const prefixId =
      typeof input.prefixId === "string" && input.prefixId
        ? String(input.prefixId)
        : null;
    const linkedLabSlug =
      typeof input.linkedLabSlug === "string" && input.linkedLabSlug.length > 0
        ? input.linkedLabSlug
        : null;

    const shortIdRes = await this.db.query(
      `select coalesce(max(short_id), 0) as max_id from forum_threads`,
    );
    const shortId = Number(shortIdRes.rows[0]?.max_id ?? 0) + 1;

    const ext = await this.hasExtendedColumns();
    const { rows } = ext
      ? await this.db.query(
          `insert into forum_threads (
             id, slug, category, title, body, author, author_id, tags, lab_href, linked_lab_slug, resolved, created_at, updated_at, vibe, node_id, pinned, locked, is_pinned, is_locked, short_id, category_id, prefix_id
            ) values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, false, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
            returning id, slug, category, title, body, author, author_id, tags, lab_href, linked_lab_slug, resolved, created_at, vibe, node_id, pinned, locked, short_id`,
          [
            id,
            slug,
            category,
            title,
            body,
            author,
            authorId,
            JSON.stringify(tags),
            labHref,
            linkedLabSlug,
            now,
            now,
            vibe,
            nodeId ?? null,
            pinned,
            locked,
            pinned,
            locked,
            shortId,
            categoryId,
            prefixId,
          ],
        )
      : await this.db.query(
          `insert into forum_threads (
             id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at, updated_at
           ) values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, false, $10, $11)
           returning id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at`,
          [
            id,
            slug,
            category,
            title,
            body,
            author,
            authorId,
            JSON.stringify(tags),
            labHref,
            now,
            now,
          ],
        );

    const row = rows[0];
    if (!row) {
      return { ok: false, error: "Falha ao criar o tópico." };
    }

    // Sincroniza contadores da área.
    await this.db
      .query(
        `update forum_categories
          set threads_count = threads_count + 1,
              last_thread_id = $1,
              last_activity_at = $2
        where id = (select category_id from forum_threads where id = $1)`,
        [id, now],
      )
      .catch(() => {});

    if (!ext) {
      this.metaByThreadId.set(id, { vibe, nodeId, pinned, locked });
    }

    return {
      ok: true,
      thread: mapThreadRow(row, [], { vibe, nodeId, pinned, locked }),
    };
  }

  async addReply(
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

    const ext = await this.hasExtendedColumns();

    return this.db.transaction(async (tx) => {
      const threadRes = await tx.query(
        ext
          ? `select id, locked from forum_threads where slug = $1 limit 1`
          : `select id from forum_threads where slug = $1 limit 1`,
        [slug],
      );
      const thread = threadRes.rows[0];
      if (!thread) {
        return { ok: false, error: "Tópico não encontrado." };
      }

      const threadId = asString(thread.id);
      const localMeta = this.metaByThreadId.get(threadId);
      const isLocked =
        typeof thread.locked === "boolean"
          ? thread.locked
          : Boolean(localMeta?.locked);

      if (isLocked) {
        return {
          ok: false,
          error: "Este tópico está bloqueado para respostas.",
        };
      }

      const replyId = `reply-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
      const now = new Date().toISOString();

      await tx.query(
        `insert into forum_replies (id, thread_id, author, author_id, body, created_at)
         values ($1, $2, $3, $4, $5, $6)`,
        [replyId, threadId, author, authorId, body, now],
      );
      await tx.query(`update forum_threads set updated_at = $1 where id = $2`, [
        now,
        threadId,
      ]);

      await tx
        .query(
          `update forum_categories
            set replies_count = replies_count + 1,
                last_thread_id = $1,
                last_activity_at = $2
          where id = (select category_id from forum_threads where id = $1)`,
          [threadId, now],
        )
        .catch(() => {});

      const updated = await this.fetchThreadBySlug(tx, slug);
      if (!updated) {
        return { ok: false, error: "Tópico não encontrado." };
      }
      return { ok: true, thread: updated };
    });
  }

  async toggleResolved(slug: string): Promise<StoredForumThread | null> {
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
      return this.fetchThreadBySlug(tx, slug);
    });
  }

  async toggleLocked(slug: string): Promise<StoredForumThread | null> {
    return this.db.transaction(async (tx) => {
      const now = new Date().toISOString();
      const res = await tx.query(
        `update forum_threads
            set locked = not locked, updated_at = $1
          where slug = $2
          returning id`,
        [now, slug],
      );
      if (res.rows.length === 0) return null;
      return this.fetchThreadBySlug(tx, slug);
    });
  }

  async getThreadByShortId(shortId: number): Promise<StoredForumThread | null> {
    const ext = await this.hasExtendedColumns();
    const selectCols = ext
      ? "id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at, edited_at, deleted_by_author_at, vibe, node_id, pinned, locked, short_id, solution_reply_id, prefix_id"
      : "id, slug, category, title, body, author, author_id, tags, lab_href, resolved, created_at";

    const { rows }: QueryResult = await this.db.query(
      `select ${selectCols}
         from forum_threads
         where short_id = $1
         limit 1`,
      [shortId],
    );
    const row = rows[0];
    if (!row) return null;

    const threadId = asString(row.id);
    const replyRes: QueryResult = await this.db.query(
      `select id, thread_id, author_id, author, body, created_at
         from forum_replies
         where thread_id = $1
         order by created_at asc`,
      [threadId],
    );

    return mapThreadRow(
      row,
      replyRes.rows.map(mapReplyRow),
      this.metaByThreadId.get(threadId),
    );
  }

  async listReplies(
    threadId: string,
    query: { page?: number; pageSize?: number } = {},
  ): Promise<{
    replies: ForumReply[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.max(1, query.pageSize ?? 20);
    const offset = (page - 1) * pageSize;

    const { rows: countRows }: QueryResult = await this.db.query(
      `select count(*) from forum_replies where thread_id = $1`,
      [threadId],
    );
    const total = Number(countRows[0]?.count ?? 0);

    const { rows }: QueryResult = await this.db.query(
      `select id, thread_id, author_id, author, body, created_at
         from forum_replies
         where thread_id = $1
         order by created_at asc
         limit $2 offset $3`,
      [threadId, pageSize, offset],
    );

    const totalPages = Math.ceil(total / pageSize);
    return {
      replies: rows.map(mapReplyRow),
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  async toggleSolution(
    slug: string,
    replyId: string,
  ): Promise<StoredForumThread | null> {
    return this.db.transaction(async (tx) => {
      const res = await tx.query(
        `select id from forum_replies where id = $1 and thread_id = (
          select id from forum_threads where slug = $2
        ) limit 1`,
        [replyId, slug],
      );
      if (res.rows.length === 0) return null;

      const nextSolutionId = await (async () => {
        const cur = await tx.query(
          `select solution_reply_id from forum_threads where slug = $1`,
          [slug],
        );
        return cur.rows[0]?.solution_reply_id === replyId ? null : replyId;
      })();

      await tx.query(
        `update forum_threads
           set solution_reply_id = $1, resolved = $2, updated_at = now()
         where slug = $3`,
        [nextSolutionId, nextSolutionId !== null, slug],
      );
      return this.fetchThreadBySlug(tx, slug);
    });
  }

  async setSolution(
    slug: string,
    replyId: string | null,
  ): Promise<StoredForumThread | null> {
    return this.db.transaction(async (tx) => {
      if (replyId !== null) {
        const res = await tx.query(
          `select id from forum_replies where id = $1 and thread_id = (
            select id from forum_threads where slug = $2
          ) limit 1`,
          [replyId, slug],
        );
        if (res.rows.length === 0) return null;
      }

      await tx.query(
        `update forum_threads
           set solution_reply_id = $1, resolved = $2, updated_at = now()
         where slug = $3`,
        [replyId, replyId !== null, slug],
      );
      return this.fetchThreadBySlug(tx, slug);
    });
  }

  async anonymizeForumUser(
    userId: string,
  ): Promise<{ threadsAnonymised: number; repliesAnonymised: number }> {
    const threadRes = await this.db.query(
      `update forum_threads
         set author = '[Utilizador Eliminado]', author_id = null
       where author_id = $1
       returning id`,
      [userId],
    );
    const threadsAnonymised = threadRes.rowCount;

    const replyRes = await this.db.query(
      `update forum_replies
         set author = '[Utilizador Eliminado]', author_id = null
       where author_id = $1`,
      [userId],
    );
    const repliesAnonymised = replyRes.rowCount;

    return { threadsAnonymised, repliesAnonymised };
  }

  async banUser(
    userId: string,
    reason: string,
    moderatorId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      await this.db.query(
        `update users set banned_at = now(), banned_reason = $2, banned_by = $3 where id = $1`,
        [userId, reason, moderatorId],
      );
      return { ok: true };
    } catch {
      return { ok: false, error: "Não foi possível banir o utilizador." };
    }
  }

  async unbanUser(
    userId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    try {
      await this.db.query(
        `update users set banned_at = null, banned_reason = null, banned_by = null where id = $1`,
        [userId],
      );
      return { ok: true };
    } catch {
      return { ok: false, error: "Não foi possível desbanir o utilizador." };
    }
  }

  async listBannedUsers(): Promise<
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
    const res = await this.db.query(`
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

  async editThread(
    slug: string,
    input: { title?: unknown; body?: unknown },
  ): Promise<
    { ok: true; thread: StoredForumThread } | { ok: false; error: string }
  > {
    const title =
      typeof input.title === "string" && input.title.trim().length > 0
        ? input.title.trim().slice(0, FORUM_LIMITS.titleMax)
        : null;
    const body =
      typeof input.body === "string" && input.body.trim().length > 0
        ? input.body.trim().slice(0, FORUM_LIMITS.bodyMax)
        : null;

    if (title == null && body == null) {
      return { ok: false, error: "Não há nada para alterar." };
    }

    return this.db.transaction(async (tx) => {
      const now = new Date().toISOString();
      const ext = await this.hasExtendedColumns();
      const sets: string[] = [];
      const params: SqlValue[] = [];
      let paramIdx = 1;

      if (title != null) {
        sets.push(`title = $${paramIdx}`);
        params.push(title);
        paramIdx += 1;
      }
      if (body != null) {
        sets.push(`body = $${paramIdx}`);
        params.push(body);
        paramIdx += 1;
      }
      if (ext) {
        sets.push(`edited_at = $${paramIdx}`);
        params.push(now);
        paramIdx += 1;
      }

      const res = await tx.query(
        `update forum_threads
            set ${sets.join(", ")}
          where slug = $${paramIdx}
          returning id`,
        [...params, slug],
      );
      if (res.rows.length === 0) {
        return { ok: false, error: "Tópico não encontrado." };
      }
      const thread = await this.fetchThreadBySlug(tx, slug);
      if (!thread) {
        return { ok: false, error: "Tópico não encontrado." };
      }
      return { ok: true, thread };
    });
  }

  async deleteThreadByAuthor(
    slug: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    return this.db.transaction(async (tx) => {
      // Não permite apagar se existirem respostas de outros utilizadores.
      const otherRes = await tx.query(
        `select 1 from forum_replies r
           join forum_threads t on t.id = r.thread_id
           where t.slug = $1 and r.author_id is not null and r.author_id <> t.author_id
           limit 1`,
        [slug],
      );
      if (otherRes.rows.length > 0) {
        return {
          ok: false,
          error:
            "Não é possível apagar este tópico porque já tem respostas de outros utilizadores.",
        };
      }

      const now = new Date().toISOString();
      const ext = await this.hasExtendedColumns();
      if (ext) {
        const res = await tx.query(
          `update forum_threads
            set body = $1, deleted_by_author_at = $2, edited_at = $2
          where slug = $3
          returning id`,
          ["", now, slug],
        );
        if (res.rows.length === 0) {
          return { ok: false, error: "Tópico não encontrado." };
        }
      } else {
        const res = await tx.query(
          `update forum_threads
            set body = $1
          where slug = $2
          returning id`,
          ["", slug],
        );
        if (res.rows.length === 0) {
          return { ok: false, error: "Tópico não encontrado." };
        }
      }
      return { ok: true };
    });
  }

  async editReply(
    slug: string,
    replyId: string,
    input: { body?: unknown },
  ): Promise<
    { ok: true; thread: StoredForumThread } | { ok: false; error: string }
  > {
    const body =
      typeof input.body === "string" && input.body.trim().length > 0
        ? input.body.trim().slice(0, FORUM_LIMITS.bodyMax)
        : null;

    if (body == null) {
      return { ok: false, error: "Não há nada para alterar." };
    }

    return this.db.transaction(async (tx) => {
      const threadRes = await tx.query(
        `select slug from forum_threads where id in (
          select thread_id from forum_replies where id = $1
        ) limit 1`,
        [replyId],
      );
      if (
        threadRes.rows.length === 0 ||
        String(threadRes.rows[0].slug) !== slug
      ) {
        return { ok: false, error: "Resposta não encontrada." };
      }

      const now = new Date().toISOString();
      const ext = await this.hasExtendedColumns();
      if (ext) {
        await tx.query(
          `update forum_replies
            set body = $1, edited_at = $2
          where id = $3`,
          [body, now, replyId],
        );
      } else {
        await tx.query(
          `update forum_replies
            set body = $1
          where id = $2`,
          [body, replyId],
        );
      }
      const thread = await this.fetchThreadBySlug(tx, slug);
      if (!thread) {
        return { ok: false, error: "Tópico não encontrado." };
      }
      return { ok: true, thread };
    });
  }

  async deleteReplyByAuthor(
    slug: string,
    replyId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    return this.db.transaction(async (tx) => {
      const threadRes = await tx.query(
        `select slug from forum_threads where id in (
          select thread_id from forum_replies where id = $1
        ) limit 1`,
        [replyId],
      );
      if (
        threadRes.rows.length === 0 ||
        String(threadRes.rows[0].slug) !== slug
      ) {
        return { ok: false, error: "Resposta não encontrada." };
      }

      const now = new Date().toISOString();
      const ext = await this.hasExtendedColumns();
      if (ext) {
        await tx.query(
          `update forum_replies
            set body = $1, deleted_by_author_at = $2, edited_at = $2
          where id = $3`,
          ["", now, replyId],
        );
      } else {
        await tx.query(
          `update forum_replies
            set body = $1
          where id = $2`,
          ["", replyId],
        );
      }
      return { ok: true };
    });
  }

  async hideReply(
    slug: string,
    replyId: string,
  ): Promise<StoredForumThread | null> {
    return this.setReplyHidden(slug, replyId, true);
  }

  async restoreReply(
    slug: string,
    replyId: string,
  ): Promise<StoredForumThread | null> {
    return this.setReplyHidden(slug, replyId, false);
  }

  private async setReplyHidden(
    slug: string,
    replyId: string,
    hidden: boolean,
  ): Promise<StoredForumThread | null> {
    const threadIdRes = await this.db.query(
      `select thread_id from forum_replies where id = $1 limit 1`,
      [replyId],
    );
    if (threadIdRes.rows.length === 0) return null;

    const threadSlugRes = await this.db.query(
      `select slug from forum_threads where id = $1 limit 1`,
      [String(threadIdRes.rows[0].thread_id)],
    );
    if (threadSlugRes.rows.length === 0) return null;
    if (threadSlugRes.rows[0].slug !== slug) return null;

    await this.db.query(`update forum_replies set hidden = $1 where id = $2`, [
      hidden,
      replyId,
    ]);

    return this.fetchThreadBySlug(this.db, slug);
  }
}
