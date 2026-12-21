/**
 * BitRaiz
 *
 * Implementação Postgres de `ForumReadsStore`. Usa `ON CONFLICT ... DO UPDATE`
 * com `GREATEST` para upsert idempotente que nunca retrocede o ponteiro de
 * leitura.
 */

import type { Dialect, SqlValue } from "@/lib/db/dialect";
import type { ForumReadsStore, ThreadReadRecord } from "@/lib/forum/reads";

export class PostgresThreadReadsStore implements ForumReadsStore {
  constructor(private readonly db: Dialect) {}

  async markThreadRead(input: {
    userId: string;
    threadSlug: string;
    lastReadAt: string;
  }): Promise<ThreadReadRecord> {
    const { rows } = await this.db.query(
      `insert into forum_thread_reads (user_id, thread_slug, last_read_at)
       values ($1, $2, $3::timestamptz)
       on conflict (user_id, thread_slug)
       do update set last_read_at = greatest(forum_thread_reads.last_read_at, excluded.last_read_at)
       returning user_id, thread_slug, last_read_at`,
      [input.userId, input.threadSlug, input.lastReadAt],
    );
    const row = rows[0];
    return {
      userId: String(row.user_id),
      threadSlug: String(row.thread_slug),
      lastReadAt: String(row.last_read_at),
    };
  }

  async listThreadReadsForUser(
    userId: string,
    threadSlugs?: string[],
  ): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    if (threadSlugs && threadSlugs.length === 0) return out;

    let sql: string;
    let params: SqlValue[];

    if (threadSlugs) {
      const placeholders = threadSlugs.map((_, i) => `$${i + 2}`).join(", ");
      sql = `select thread_slug, last_read_at
             from forum_thread_reads
             where user_id = $1 and thread_slug in (${placeholders})`;
      params = [userId, ...threadSlugs];
    } else {
      sql = `select thread_slug, last_read_at
             from forum_thread_reads
             where user_id = $1`;
      params = [userId];
    }

    const { rows } = await this.db.query(sql, params);
    for (const row of rows) {
      out[String(row.thread_slug)] = String(row.last_read_at);
    }
    return out;
  }

  async deleteThreadReadsForUser(userId: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from forum_thread_reads where user_id = $1`,
      [userId],
    );
    return rowCount;
  }
}
