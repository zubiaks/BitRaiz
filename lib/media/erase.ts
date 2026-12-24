import "server-only";

import type { Dialect } from "@/lib/db/dialect";
import { parseMediaKey } from "@/lib/media/keys";
import type { StorageClient } from "@/lib/media/storage-client";

export type MediaErasure = {
  rowsDeleted: number;
  objectsDeleted: number;
};

function mediaKeyFromUrl(url: string | null, userId: string): string | null {
  if (!url) return null;
  let pathname = url;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return null;
  }
  const parts = pathname.split("/").filter(Boolean);
  const candidate = parts.slice(-3).join("/");
  const key = parseMediaKey(candidate);
  return key?.userId === userId ? candidate : null;
}

export async function eraseMediaForUser(
  db: Dialect,
  userId: string,
  storage: StorageClient | null,
  avatarUrl: string | null,
  signature: string | null,
): Promise<MediaErasure> {
  const keys = new Set<string>();
  const avatar = mediaKeyFromUrl(avatarUrl, userId);
  const signatureKey = mediaKeyFromUrl(signature, userId);
  if (avatar) keys.add(avatar);
  if (signatureKey) keys.add(signatureKey);

  const { rows } = await db.query(
    `select key, status from media_uploads where user_id = $1`,
    [userId],
  );
  const removable = (rows as { key: string; status: string }[]).filter(
    (row) => row.status === "pending" || row.status === "orphaned",
  );
  for (const row of removable) keys.add(row.key);

  let objectsDeleted = 0;
  if (storage) {
    for (const key of keys) {
      try {
        await storage.delete(key);
        objectsDeleted += 1;
      } catch {
        continue;
      }
    }
  }

  let rowsDeleted = 0;
  for (const row of removable) {
    const { rowCount } = await db.query(
      `delete from media_uploads where user_id = $1 and key = $2`,
      [userId, row.key],
    );
    rowsDeleted += rowCount;
  }

  return { rowsDeleted, objectsDeleted };
}
