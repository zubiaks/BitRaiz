import type { Dialect, SqlValue } from "@/lib/db/dialect";
import type {
  CreateNotificationInput,
  CreateReportInput,
  ForumNotification,
  ForumReport,
  ListNotificationsQuery,
  NotificationKind,
  NotificationPreferences,
  ReportStatus,
  ThreadMute,
  UpdateReportInput,
} from "@/lib/forum/notifications";

function newId(): string {
  return `fnf-${crypto.randomUUID()}`;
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

function asBoolean(value: unknown): boolean {
  return Boolean(value);
}

function mapNotificationRow(row: Record<string, unknown>): ForumNotification {
  return {
    id: asString(row.id),
    userId: asString(row.user_id),
    actorUserId: asNullableString(row.actor_user_id),
    threadSlug: asString(row.thread_slug),
    replyId: asNullableString(row.reply_id),
    kind: (asString(row.kind) as NotificationKind) ?? "reply",
    readAt: asNullableString(row.read_at),
    createdAt: toIso(row.created_at),
  };
}

function mapPreferencesRow(
  row: Record<string, unknown>,
): NotificationPreferences {
  return {
    userId: asString(row.user_id),
    notifyReplies: asBoolean(row.notify_replies),
    notifyMentions: asBoolean(row.notify_mentions),
    notifyModeration: asBoolean(row.notify_moderation),
    updatedAt: toIso(row.updated_at),
  };
}

function mapThreadMuteRow(row: Record<string, unknown>): ThreadMute {
  return {
    userId: asString(row.user_id),
    threadSlug: asString(row.thread_slug),
    createdAt: toIso(row.created_at),
  };
}

function mapReportRow(row: Record<string, unknown>): ForumReport {
  return {
    id: asString(row.id),
    threadSlug: asNullableString(row.thread_slug),
    replyId: asNullableString(row.reply_id),
    reporterUserId: asNullableString(row.reporter_user_id),
    reason: asString(row.reason),
    status: (asString(row.status) as ReportStatus) ?? "open",
    resolvedBy: asNullableString(row.resolved_by),
    resolvedAt: asNullableString(row.resolved_at),
    createdAt: toIso(row.created_at),
  };
}

export class PostgresNotificationsStore {
  constructor(private readonly db: Dialect) {}

  async createNotification(
    input: CreateNotificationInput,
  ): Promise<
    { ok: true; notification: ForumNotification } | { ok: false; error: string }
  > {
    const id = newId();
    const now = new Date().toISOString();
    const { rows } = await this.db.query(
      `insert into forum_notifications (
         id, user_id, actor_user_id, thread_slug, reply_id, kind, read_at, created_at
       ) values ($1, $2, $3, $4, $5, $6, null, $7)
       returning id, user_id, actor_user_id, thread_slug, reply_id, kind, read_at, created_at`,
      [
        id,
        input.userId,
        input.actorUserId ?? null,
        input.threadSlug,
        input.replyId ?? null,
        input.kind,
        now,
      ],
    );
    const row = rows[0];
    if (!row) {
      return { ok: false, error: "Falha ao criar a notificação." };
    }
    return { ok: true, notification: mapNotificationRow(row) };
  }

  async listNotifications(
    query: ListNotificationsQuery,
  ): Promise<{ notifications: ForumNotification[]; total: number }> {
    const conditions: string[] = [];
    const params: SqlValue[] = [];
    params.push(query.userId);
    conditions.push(`user_id = $${params.length}`);
    if (query.unreadOnly) {
      conditions.push(`read_at is null`);
    }

    const countSql = `select count(*) as c from forum_notifications where ${conditions.join(" and ")}`;
    const { rows: countRows } = await this.db.query(countSql, params);
    const total = Number(countRows[0]?.c ?? 0);

    const offset = Math.max(0, Number(query.offset ?? 0));
    const limit = Math.max(1, Math.min(200, Number(query.limit ?? 50)));
    params.push(limit, offset);

    const sql = `select id, user_id, actor_user_id, thread_slug, reply_id, kind, read_at, created_at
      from forum_notifications
      where ${conditions.join(" and ")}
      order by created_at desc
      limit $${params.length - 1} offset $${params.length}`;
    const { rows } = await this.db.query(sql, params);

    return {
      notifications: rows.map(mapNotificationRow),
      total,
    };
  }

  async markNotificationRead(
    notificationId: string,
    userId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    const { rowCount } = await this.db.query(
      `update forum_notifications
         set read_at = $1
       where id = $2 and user_id = $3 and read_at is null`,
      [new Date().toISOString(), notificationId, userId],
    );
    if (rowCount === 0) {
      const exists = await this.db.query(
        `select 1 from forum_notifications where id = $1 and user_id = $2 limit 1`,
        [notificationId, userId],
      );
      if (exists.rows.length === 0) {
        return { ok: false, error: "Notificação não encontrada." };
      }
      return { ok: true };
    }
    return { ok: true };
  }

  async markAllNotificationsRead(userId: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `update forum_notifications
         set read_at = $1
       where user_id = $2 and read_at is null`,
      [new Date().toISOString(), userId],
    );
    return rowCount;
  }

  async unreadCount(userId: string): Promise<number> {
    const { rows } = await this.db.query(
      `select count(*) as c from forum_notifications where user_id = $1 and read_at is null`,
      [userId],
    );
    return Number(rows[0]?.c ?? 0);
  }

  async createReport(
    input: CreateReportInput,
  ): Promise<{ ok: true; report: ForumReport } | { ok: false; error: string }> {
    const id = newId();
    const now = new Date().toISOString();
    const { rows } = await this.db.query(
      `insert into forum_reports (
         id, thread_slug, reply_id, reporter_user_id, reason, status, resolved_by, resolved_at, created_at
       ) values ($1, $2, $3, $4, $5, 'open', null, null, $6)
       returning id, thread_slug, reply_id, reporter_user_id, reason, status, resolved_by, resolved_at, created_at`,
      [
        id,
        input.threadSlug ?? null,
        input.replyId ?? null,
        input.reporterUserId ?? null,
        input.reason.trim(),
        now,
      ],
    );
    const row = rows[0];
    if (!row) {
      return { ok: false, error: "Falha ao criar a denúncia." };
    }
    return { ok: true, report: mapReportRow(row) };
  }

  async listReports(
    status?: ReportStatus,
    limit = 50,
    offset = 0,
  ): Promise<ForumReport[]> {
    const conditions: string[] = [];
    const params: SqlValue[] = [];
    if (status) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    const where =
      conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
    const off = Math.max(0, Number(offset));
    const lim = Math.max(1, Math.min(200, Number(limit)));
    params.push(lim, off);

    const sql = `select id, thread_slug, reply_id, reporter_user_id, reason, status, resolved_by, resolved_at, created_at
      from forum_reports
      ${where}
      order by created_at desc
      limit $${params.length - 1} offset $${params.length}`;
    const { rows } = await this.db.query(sql, params);
    return rows.map(mapReportRow);
  }

  async updateReport(
    reportId: string,
    input: UpdateReportInput,
  ): Promise<{ ok: true; report: ForumReport } | { ok: false; error: string }> {
    const now = new Date().toISOString();
    const resolvedAt = input.status !== "open" ? now : null;
    const { rows } = await this.db.query(
      `update forum_reports
         set status = $1, resolved_by = $2, resolved_at = $3
       where id = $4
       returning id, thread_slug, reply_id, reporter_user_id, reason, status, resolved_by, resolved_at, created_at`,
      [input.status, input.resolvedBy ?? null, resolvedAt, reportId],
    );
    const row = rows[0];
    if (!row) {
      return { ok: false, error: "Denúncia não encontrada." };
    }
    return { ok: true, report: mapReportRow(row) };
  }

  async deleteNotificationsForUser(userId: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from forum_notifications where user_id = $1`,
      [userId],
    );
    return rowCount;
  }

  async anonymizeReportsForUser(userId: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `update forum_reports
         set reporter_user_id = null
       where reporter_user_id = $1`,
      [userId],
    );
    return rowCount;
  }

  async getNotificationPreferences(
    userId: string,
  ): Promise<NotificationPreferences> {
    const { rows } = await this.db.query(
      `select user_id, notify_replies, notify_mentions, notify_moderation, updated_at
         from forum_notification_preferences
        where user_id = $1
        limit 1`,
      [userId],
    );
    const row = rows[0];
    if (!row) {
      return {
        userId,
        notifyReplies: true,
        notifyMentions: true,
        notifyModeration: true,
        updatedAt: new Date().toISOString(),
      };
    }
    return mapPreferencesRow(row);
  }

  async upsertNotificationPreferences(
    userId: string,
    prefs: Partial<{
      notifyReplies: boolean;
      notifyMentions: boolean;
      notifyModeration: boolean;
    }>,
  ): Promise<NotificationPreferences> {
    const existing = await this.getNotificationPreferences(userId);
    const now = new Date().toISOString();
    const notifyReplies = prefs.notifyReplies ?? existing.notifyReplies;
    const notifyMentions = prefs.notifyMentions ?? existing.notifyMentions;
    const notifyModeration =
      prefs.notifyModeration ?? existing.notifyModeration;

    await this.db.query(
      `insert into forum_notification_preferences (
         user_id, notify_replies, notify_mentions, notify_moderation, updated_at
       ) values ($1, $2, $3, $4, $5)
       on conflict (user_id) do update set
         notify_replies = $2,
         notify_mentions = $3,
         notify_moderation = $4,
         updated_at = $5`,
      [userId, notifyReplies, notifyMentions, notifyModeration, now],
    );

    return {
      userId,
      notifyReplies,
      notifyMentions,
      notifyModeration,
      updatedAt: now,
    };
  }

  async isThreadMuted(userId: string, threadSlug: string): Promise<boolean> {
    const { rows } = await this.db.query(
      `select 1 from forum_thread_mutes
        where user_id = $1 and thread_slug = $2
        limit 1`,
      [userId, threadSlug],
    );
    return rows.length > 0;
  }

  async muteThread(userId: string, threadSlug: string): Promise<void> {
    const already = await this.isThreadMuted(userId, threadSlug);
    if (already) return;
    await this.db.query(
      `insert into forum_thread_mutes (user_id, thread_slug, created_at)
        values ($1, $2, $3)
        on conflict (user_id, thread_slug) do nothing`,
      [userId, threadSlug, new Date().toISOString()],
    );
  }

  async unmuteThread(userId: string, threadSlug: string): Promise<void> {
    await this.db.query(
      `delete from forum_thread_mutes
        where user_id = $1 and thread_slug = $2`,
      [userId, threadSlug],
    );
  }

  async listMutedThreads(userId: string): Promise<ThreadMute[]> {
    const { rows } = await this.db.query(
      `select user_id, thread_slug, created_at
         from forum_thread_mutes
        where user_id = $1
        order by created_at desc`,
      [userId],
    );
    return rows.map(mapThreadMuteRow);
  }
}
