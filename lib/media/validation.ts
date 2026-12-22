const MAGIC: Record<string, number[]> = {
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/webp": [0x52, 0x49, 0x46, 0x46],
  "image/avif": [0x00, 0x00, 0x00],
};

export function detectMime(buffer: Buffer): string | null {
  for (const [mime, bytes] of Object.entries(MAGIC)) {
    if (bytes.every((b, i) => buffer[i] === b)) {
      if (mime === "image/webp") {
        if (buffer.toString("ascii", 8, 12) !== "WEBP") return null;
      }
      if (mime === "image/avif") {
        if (
          buffer.toString("ascii", 4, 8) !== "ftyp" ||
          buffer.toString("ascii", 8, 12) !== "avif"
        ) {
          return null;
        }
      }
      return mime;
    }
  }
  return null;
}

import { ALLOWED_MEDIA_TYPES, MEDIA_LIMITS, type MediaKind } from "./config";

export type ValidationResult =
  | { ok: true; mime: keyof typeof ALLOWED_MEDIA_TYPES; ext: string }
  | { ok: false; reason: string; status: number };

export function validateUpload(
  kind: MediaKind,
  size: number,
  buffer: Buffer,
): ValidationResult {
  const limits = MEDIA_LIMITS[kind];
  if (size <= 0) return { ok: false, reason: "ficheiro-vazio", status: 400 };
  if (size > limits.maxBytes)
    return { ok: false, reason: "ficheiro-grande", status: 413 };
  const mime = detectMime(buffer);
  if (!mime || !(mime in ALLOWED_MEDIA_TYPES)) {
    return { ok: false, reason: "formato-invalido", status: 415 };
  }
  return {
    ok: true,
    mime: mime as keyof typeof ALLOWED_MEDIA_TYPES,
    ext: ALLOWED_MEDIA_TYPES[mime as keyof typeof ALLOWED_MEDIA_TYPES],
  };
}
