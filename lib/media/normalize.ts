import sharp from "sharp";
import type { MediaKind } from "./config";
import { MEDIA_LIMITS } from "./config";

export async function normalizeImage(
  input: Buffer,
  kind: MediaKind,
): Promise<{ buffer: Buffer; mime: "image/webp" }> {
  const limits = MEDIA_LIMITS[kind];
  const out = await sharp(input)
    .rotate()
    .resize(limits.maxWidth, limits.maxHeight, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();
  return { buffer: out, mime: "image/webp" };
}
