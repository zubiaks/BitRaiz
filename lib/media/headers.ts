export const MEDIA_RESPONSE_HEADERS = {
  "cache-control": "public, max-age=31536000, immutable",
  "cross-origin-resource-policy": "cross-origin",
} as const;

export const MEDIA_UPLOAD_HEADERS = {
  "cache-control": "no-store",
} as const;
