import "server-only";

import type { Dialect } from "@/lib/db/dialect";
import type { RateLimitStore } from "@/lib/auth/email-challenges";

export class PostgresRateLimitStore implements RateLimitStore {
  constructor(private readonly db: Dialect) {}

  async hit(key: string, windowSeconds: number): Promise<number> {
    const { rows } = await this.db.query(
      `insert into auth_email_rate_limits (key, window_start, count)
       values ($1, now(), 1)
       on conflict (key) do update
       set count = case
             when auth_email_rate_limits.window_start <= now() - make_interval(secs => $2)
               then 1
             else auth_email_rate_limits.count + 1
           end,
           window_start = case
             when auth_email_rate_limits.window_start <= now() - make_interval(secs => $2)
               then now()
             else auth_email_rate_limits.window_start
           end,
           updated_at = now()
       returning count`,
      [key, windowSeconds],
    );

    return Number(rows[0]?.count ?? 0);
  }

  async prune(olderThanIso: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from auth_email_rate_limits where window_start < $1`,
      [olderThanIso],
    );

    return rowCount ?? 0;
  }
}
