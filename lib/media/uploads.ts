import "server-only";

import { getPostgresDialect } from "@/lib/db/postgres";

export type MediaUploadStatus = "pending" | "attached" | "orphaned";

export async function recordMediaUploadPending(
  key: string,
  userId: string,
  url: string,
): Promise<void> {
  const db = await getPostgresDialect();
  await db.query(
    `insert into media_uploads (key, user_id, status, url, created_at)
     values ($1, $2, 'pending', $3, now())
     on conflict (key) do update
       set status = excluded.status,
           url = excluded.url,
           created_at = now()`,
    [key, userId, url],
  );
}

export async function markMediaUploadsAttached(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const db = await getPostgresDialect();
  await db.query(
    `update media_uploads
       set status = 'attached', attached_at = now()
     where key = any($1::text[])
       and status = 'pending'`,
    [keys],
  );
}

export async function markMediaUploadOrphaned(key: string): Promise<void> {
  const db = await getPostgresDialect();
  await db.query(
    `update media_uploads
       set status = 'orphaned'
     where key = $1 and status = 'pending'`,
    [key],
  );
}

export async function cleanupOrphanedMediaUploads(
  olderThanHours: number,
): Promise<{ deletedKeys: string[] }> {
  const db = await getPostgresDialect();
  const { rows } = await db.query(
    `delete from media_uploads
     where status = 'pending'
       and created_at < now() - ($1 || '24 hours')::interval
     returning key`,
    [olderThanHours],
  );
  return { deletedKeys: (rows as { key: string }[]).map((r) => r.key) };
}
