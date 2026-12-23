export const MEDIA_LIMITS = {
  avatar: { maxBytes: 4 * 1024 * 1024, maxWidth: 400, maxHeight: 200 },
  signature: { maxBytes: 2 * 1024 * 1024, maxWidth: 1600, maxHeight: 600 },
  forum: { maxBytes: 2 * 1024 * 1024, maxWidth: 2400, maxHeight: 2400 },
} as const;

export type MediaKind = "avatar" | "signature" | "forum";

export const ALLOWED_MEDIA_TYPES = {
  "image/webp": "webp",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/avif": "avif",
} as const;

export type AllowedMimeType = keyof typeof ALLOWED_MEDIA_TYPES;

export const MEDIA_CACHE = {
  immutable: "public, max-age=31536000, immutable",
  noStore: "no-store",
} as const;

export const MEDIA_FALLBACK = {
  avatar: "/images/default-avatar.svg",
  signature: "/images/default-signature.svg",
} as const;

export function mediaBucket(): string {
  return process.env.NEON_MEDIA_BUCKET?.trim() || "media";
}

export function mediaPublicBase(): string | null {
  const base = process.env.AWS_ENDPOINT_URL_S3?.trim();
  return base ? base.replace(/\/+$/, "") : null;
}

export function mediaConfigured(): boolean {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID?.trim() &&
    process.env.AWS_SECRET_ACCESS_KEY?.trim() &&
    process.env.AWS_ENDPOINT_URL_S3?.trim() &&
    process.env.AWS_REGION?.trim(),
  );
}
