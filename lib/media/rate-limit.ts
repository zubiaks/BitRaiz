import "server-only";

import { getPostgresDialect } from "@/lib/db/postgres";
import { FORUM_UPLOAD_LIMITS } from "./upload-config";

export type MediaRateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

type WindowEntry = { windowStart: number; count: number };

const HOUR_MS = 60 * 60 * 1000;
const memoryWindows = new Map<string, WindowEntry>();

function windowStartFor(now: number): number {
  return Math.floor(now / HOUR_MS) * HOUR_MS;
}

function resultFor(
  count: number,
  windowStart: number,
  now: number,
): MediaRateLimitResult {
  const allowed = count <= FORUM_UPLOAD_LIMITS.uploadsPerHour;
  return {
    allowed,
    remaining: Math.max(0, FORUM_UPLOAD_LIMITS.uploadsPerHour - count),
    retryAfterSeconds: allowed
      ? 0
      : Math.max(1, Math.ceil((windowStart + HOUR_MS - now) / 1000)),
  };
}

export function checkMediaUploadRateLimitMemory(
  userId: string,
  now = Date.now(),
): MediaRateLimitResult {
  const key = `forum-image:${userId}`;
  const windowStart = windowStartFor(now);
  const current = memoryWindows.get(key);
  const count =
    current && current.windowStart === windowStart ? current.count + 1 : 1;
  memoryWindows.set(key, { windowStart, count });

  if (memoryWindows.size > 5000) {
    const cutoff = now - HOUR_MS;
    for (const [entryKey, entry] of memoryWindows) {
      if (entry.windowStart < cutoff) memoryWindows.delete(entryKey);
    }
  }

  return resultFor(count, windowStart, now);
}

export async function checkMediaUploadRateLimit(
  userId: string,
  now = Date.now(),
): Promise<MediaRateLimitResult> {
  if (!process.env.COMMUNITY_DATABASE_URL?.trim()) {
    return checkMediaUploadRateLimitMemory(userId, now);
  }

  const db = await getPostgresDialect();
  const windowStart = windowStartFor(now);

  // Recicla linhas de janelas expiradas para não crescer indefinidamente.
  await db.query(
    `delete from media_upload_rate_limits
     where window_start < now() - interval '1 hour'`,
  );

  const { rows } = await db.query(
    `insert into media_upload_rate_limits (key, window_start, count)
     values ($1, $2, 1)
     on conflict (key) do update
       set count = case
             when media_upload_rate_limits.window_start = excluded.window_start
               then media_upload_rate_limits.count + 1
             else 1
           end,
           window_start = excluded.window_start,
           updated_at = now()
     returning count`,
    [`forum-image:${userId}`, new Date(windowStart)],
  );

  const count = Number(rows[0]?.count ?? 0);
  return resultFor(count, windowStart, now);
}

export function resetMediaRateLimitStoreForTests(): void {
  memoryWindows.clear();
}
