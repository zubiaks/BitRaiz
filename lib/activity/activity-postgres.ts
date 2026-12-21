import type { Dialect, SqlValue } from "@/lib/db/dialect";
import type {
  ActivityMention,
  ActivityMentionsResult,
  ActivityMentionsStore,
  ActivitySourceType,
  CreateActivityMentionInput,
  ListActivityMentionsQuery,
} from "@/lib/activity/activity";

function newId(): string {
  return `act-${crypto.randomUUID()}`;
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

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function mapMentionRow(row: Record<string, unknown>): ActivityMention {
  return {
    id: asString(row.id),
    targetUserId: asString(row.target_user_id),
    sourceType: (asString(row.source_type) as ActivitySourceType) ?? "mention",
    sourceId: asString(row.source_id),
    area: asString(row.area),
    threadSlug: asString(row.thread_slug),
    threadTitle: asString(row.thread_title),
    replyId: asNullableString(row.reply_id),
    anchor: asNullableString(row.anchor),
    actor: {
      id: asString(row.actor_id),
      handle: asString(row.actor_handle),
      displayName: asString(row.actor_display_name),
      avatarUrl: asNullableString(row.actor_avatar_url),
    },
    excerpt: asString(row.excerpt),
    editedAt: asNullableString(row.edited_at),
    createdAt: toIso(row.created_at),
    readAt: asNullableString(row.read_at),
  };
}

function encodeCursor(createdAt: string, id: string): string {
  return Buffer.from(JSON.stringify({ createdAt, id })).toString("base64url");
}

function decodeCursor(cursor: string): { createdAt: string; id: string } {
  return JSON.parse(Buffer.from(cursor, "base64url").toString()) as {
    createdAt: string;
    id: string;
  };
}

export class PostgresActivityMentionsStore implements ActivityMentionsStore {
  constructor(private readonly db: Dialect) {}

  async createMention(
    input: CreateActivityMentionInput,
  ): Promise<
    { ok: true; mention: ActivityMention } | { ok: false; error: string }
  > {
    const id = newId();
    const now = new Date().toISOString();
    const { rows } = await this.db.query(
      `insert into activity_mentions (
         id, target_user_id, source_type, source_id, area, thread_slug,
         thread_title, reply_id, anchor, actor_id, actor_handle,
         actor_display_name, actor_avatar_url, excerpt, edited_at, created_at
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       on conflict (target_user_id, source_type, source_id) do update set
         thread_title = excluded.thread_title,
         reply_id = excluded.reply_id,
         anchor = excluded.anchor,
         actor_handle = excluded.actor_handle,
         actor_display_name = excluded.actor_display_name,
         actor_avatar_url = excluded.actor_avatar_url,
         excerpt = excluded.excerpt,
         edited_at = excluded.edited_at
       returning id, target_user_id, source_type, source_id, area, thread_slug,
                 thread_title, reply_id, anchor, actor_id, actor_handle,
                 actor_display_name, actor_avatar_url, excerpt, edited_at,
                 created_at, read_at`,
      [
        id,
        input.targetUserId,
        input.sourceType,
        input.sourceId,
        input.area,
        input.threadSlug,
        input.threadTitle,
        input.replyId ?? null,
        input.anchor ?? null,
        input.actor.id,
        input.actor.handle,
        input.actor.displayName,
        input.actor.avatarUrl,
        input.excerpt,
        input.editedAt ?? null,
        now,
      ],
    );
    const row = rows[0];
    if (!row) {
      return { ok: false, error: "Falha ao criar a menção." };
    }
    return { ok: true, mention: mapMentionRow(row) };
  }

  async listActivityMentions(
    query: ListActivityMentionsQuery,
  ): Promise<ActivityMentionsResult> {
    const conditions: string[] = [];
    const params: SqlValue[] = [];
    let paramIndex = 0;

    paramIndex += 1;
    params.push(query.userId);
    conditions.push(`target_user_id = $${paramIndex}`);

    if (query.unreadOnly) {
      conditions.push(`read_at is null`);
    }

    if (query.area) {
      paramIndex += 1;
      params.push(query.area);
      conditions.push(`area = $${paramIndex}`);
    }

    // Mutes de tópico (servidor): exclui itens de tópicos silenciados.
    conditions.push(`
      thread_slug not in (
        select thread_slug from forum_thread_mutes where user_id = $${paramIndex + 1}
      )
    `);
    params.push(query.userId);
    paramIndex += 1;

    // Respostas ocultas/removidas (servidor): exclui menções a respostas
    // escondidas ou apagadas pelo autor.
    conditions.push(`
      not (
        source_type = 'reply_mention'
        and reply_id is not null
        and reply_id in (
          select id from forum_replies
          where hidden = true or deleted_by_author_at is not null
        )
      )
    `);

    // Cursor de paginação (keyset): (created_at, id) < cursor.
    if (query.cursor) {
      try {
        const { createdAt, id } = decodeCursor(query.cursor);
        paramIndex += 1;
        params.push(createdAt);
        conditions.push(
          `(created_at, id) < ($${paramIndex}, $${paramIndex + 1})`,
        );
        paramIndex += 1;
        params.push(id);
      } catch {
        // Cursor inválido: ignora e começa do início.
      }
    }

    const where = `where ${conditions.join(" and ")}`;

    const unreadOnlyCountSql = `select count(*) as c from activity_mentions ${where} and read_at is null`;
    const { rows: unreadRows } = await this.db.query(
      unreadOnlyCountSql,
      params,
    );
    const unreadCount = Number(unreadRows[0]?.c ?? 0);

    // Contagens suprimidas (servidor).
    const suppressedMutedSql = `
      select count(*) as c from activity_mentions
      where target_user_id = $${1}
        and thread_slug in (
          select thread_slug from forum_thread_mutes where user_id = $${1}
        )
    `;
    const { rows: mutedRows } = await this.db.query(suppressedMutedSql, [
      query.userId,
    ]);
    const suppressedMutedThreads = Number(mutedRows[0]?.c ?? 0);

    const suppressedHiddenSql = `
      select count(*) as c from activity_mentions
      where target_user_id = $${1}
        and source_type = 'reply_mention'
        and reply_id is not null
        and reply_id in (
          select id from forum_replies
          where hidden = true or deleted_by_author_at is not null
        )
    `;
    const { rows: hiddenRows } = await this.db.query(suppressedHiddenSql, [
      query.userId,
    ]);
    const suppressedHiddenReplies = Number(hiddenRows[0]?.c ?? 0);

    const limit = Math.max(1, Math.min(50, Number(query.limit ?? 20)));
    paramIndex += 1;
    params.push(limit + 1); // busca um a mais para detetar próxima página

    const sql = `
      select id, target_user_id, source_type, source_id, area, thread_slug,
             thread_title, reply_id, anchor, actor_id, actor_handle,
             actor_display_name, actor_avatar_url, excerpt, edited_at,
             created_at, read_at
      from activity_mentions
      ${where}
      order by created_at desc, id desc
      limit $${paramIndex}
    `;
    const { rows } = await this.db.query(sql, params);

    const allItems = rows.map(mapMentionRow);

    let nextCursor: string | null = null;
    const pageItems = allItems.slice(0, limit);
    const last = pageItems[pageItems.length - 1];
    if (last && allItems.length > limit) {
      nextCursor = encodeCursor(last.createdAt, last.id);
    }

    return {
      items: pageItems,
      nextCursor,
      unreadCount,
      suppressed: {
        mutedThreads: suppressedMutedThreads,
        hiddenReplies: suppressedHiddenReplies,
      },
    };
  }

  async markMentionRead(
    mentionId: string,
    userId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    const { rowCount } = await this.db.query(
      `update activity_mentions
         set read_at = $1
       where id = $2 and target_user_id = $3 and read_at is null`,
      [new Date().toISOString(), mentionId, userId],
    );
    if (rowCount === 0) {
      const exists = await this.db.query(
        `select 1 from activity_mentions where id = $1 and target_user_id = $2 limit 1`,
        [mentionId, userId],
      );
      if (exists.rows.length === 0) {
        return { ok: false, error: "Menção não encontrada." };
      }
      return { ok: true };
    }
    return { ok: true };
  }

  async markAllMentionsRead(userId: string, before?: string): Promise<number> {
    if (before) {
      const { rowCount } = await this.db.query(
        `update activity_mentions
           set read_at = $1
         where target_user_id = $2 and read_at is null and created_at <= $3`,
        [new Date().toISOString(), userId, new Date(before).toISOString()],
      );
      return rowCount;
    }
    const { rowCount } = await this.db.query(
      `update activity_mentions
         set read_at = $1
       where target_user_id = $2 and read_at is null`,
      [new Date().toISOString(), userId],
    );
    return rowCount;
  }

  async dismissMention(
    mentionId: string,
    userId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    const { rowCount } = await this.db.query(
      `delete from activity_mentions where id = $1 and target_user_id = $2`,
      [mentionId, userId],
    );
    if (rowCount === 0) {
      return { ok: false, error: "Menção não encontrada." };
    }
    return { ok: true };
  }

  async unreadCount(userId: string): Promise<number> {
    const { rows } = await this.db.query(
      `select count(*) as c from activity_mentions
         where target_user_id = $1 and read_at is null`,
      [userId],
    );
    return Number(rows[0]?.c ?? 0);
  }

  async deleteMentionsForUser(userId: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from activity_mentions where target_user_id = $1`,
      [userId],
    );
    return rowCount;
  }
}
