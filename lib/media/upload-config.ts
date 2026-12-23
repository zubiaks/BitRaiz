import "server-only";

import { randomUUID } from "node:crypto";
import { mediaBucket, mediaPublicBase } from "./config";

export const FORUM_UPLOAD_LIMITS = {
  maxBytes: 2 * 1024 * 1024,
  expiresInSeconds: 60,
  uploadsPerHour: 10,
} as const;

export const FORUM_ALLOWED_MIME_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;

export type ForumMimeType = keyof typeof FORUM_ALLOWED_MIME_TYPES;

export function isForumMimeType(value: unknown): value is ForumMimeType {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(FORUM_ALLOWED_MIME_TYPES, value)
  );
}

export function forumMediaExtension(mime: ForumMimeType): string {
  return FORUM_ALLOWED_MIME_TYPES[mime];
}

export function buildForumMediaKey(userId: string, ext: string): string {
  return `forum/${userId}/${randomUUID()}.${ext}`;
}

export function isForumMediaKey(key: string, userId: string): boolean {
  const parts = key.split("/");
  if (parts.length !== 3 || parts[0] !== "forum" || parts[1] !== userId) {
    return false;
  }
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/.test(
    parts[2],
  );
}

export function forumMediaPublicUrl(key: string): string | null {
  const base = mediaPublicBase();
  if (!base) return null;
  return `${base}/${mediaBucket()}/${key}`;
}
