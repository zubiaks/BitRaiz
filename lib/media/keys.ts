import type { MediaKind } from "./config";

export function mediaKey(
  kind: MediaKind,
  userId: string,
  version: number,
  ext: string,
): string {
  const dir = kind === "avatar" ? "avatars" : "signatures";
  return `${dir}/${userId}/v${version}.${ext}`;
}

export function parseMediaKey(
  key: string,
): { kind: MediaKind; userId: string; version: number; ext: string } | null {
  const m = key.match(/^(avatars|signatures)\/([^/]+)\/v(\d+)\.([a-z0-9]+)$/);
  if (!m) return null;
  return {
    kind: m[1] === "avatars" ? "avatar" : "signature",
    userId: m[2],
    version: Number(m[3]),
    ext: m[4],
  };
}
