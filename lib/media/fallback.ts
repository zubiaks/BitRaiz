import { MEDIA_FALLBACK } from "./config";

export function resolveMediaUrl(
  url: string | null,
  kind: "avatar" | "signature",
): string {
  if (!url) return MEDIA_FALLBACK[kind];
  return url;
}

export function withFallback(
  src: string | null,
  kind: "avatar" | "signature",
): string {
  return src && src.trim() ? src : MEDIA_FALLBACK[kind];
}
