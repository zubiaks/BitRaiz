import { describe, expect, it } from "vitest";
import {
  FORUM_ALLOWED_MIME_TYPES,
  FORUM_UPLOAD_LIMITS,
  buildForumMediaKey,
  forumMediaExtension,
  forumMediaPublicUrl,
  isForumMediaKey,
  isForumMimeType,
} from "./upload-config";

describe("lib/media/upload-config", () => {
  it("accepts only png/jpeg/webp", () => {
    expect(isForumMimeType("image/png")).toBe(true);
    expect(isForumMimeType("image/jpeg")).toBe(true);
    expect(isForumMimeType("image/webp")).toBe(true);
    expect(isForumMimeType("image/svg+xml")).toBe(false);
    expect(isForumMimeType("image/avif")).toBe(false);
    expect(isForumMimeType("text/plain")).toBe(false);
    expect(isForumMimeType(undefined)).toBe(false);
  });

  it("maps mime to extension", () => {
    expect(forumMediaExtension("image/png")).toBe("png");
    expect(forumMediaExtension("image/jpeg")).toBe("jpg");
    expect(forumMediaExtension("image/webp")).toBe("webp");
  });

  it("builds a key that matches the ownership pattern", () => {
    const key = buildForumMediaKey("user-1", "png");
    expect(key.startsWith("forum/user-1/")).toBe(true);
    expect(isForumMediaKey(key, "user-1")).toBe(true);
  });

  it("rejects keys from other users or bad shapes", () => {
    const key = buildForumMediaKey("user-1", "png");
    expect(isForumMediaKey(key, "user-2")).toBe(false);
    expect(isForumMediaKey("forum/user-1/x.png", "user-1")).toBe(false);
    expect(isForumMediaKey("avatars/user-1/v1.webp", "user-1")).toBe(false);
  });

  it("builds a public url when the endpoint is configured", () => {
    const prev = process.env.AWS_ENDPOINT_URL_S3;
    const prevBucket = process.env.NEON_MEDIA_BUCKET;
    process.env.AWS_ENDPOINT_URL_S3 = "https://example.storage.neon.tech/";
    process.env.NEON_MEDIA_BUCKET = "media";
    try {
      expect(forumMediaPublicUrl("forum/u/1.png")).toBe(
        "https://example.storage.neon.tech/media/forum/u/1.png",
      );
    } finally {
      process.env.AWS_ENDPOINT_URL_S3 = prev;
      process.env.NEON_MEDIA_BUCKET = prevBucket;
    }
  });

  it("returns null when the endpoint is missing", () => {
    const prev = process.env.AWS_ENDPOINT_URL_S3;
    delete process.env.AWS_ENDPOINT_URL_S3;
    try {
      expect(forumMediaPublicUrl("forum/u/1.png")).toBeNull();
    } finally {
      if (prev !== undefined) process.env.AWS_ENDPOINT_URL_S3 = prev;
    }
  });

  it("exposes the documented limits", () => {
    expect(FORUM_UPLOAD_LIMITS.maxBytes).toBe(2 * 1024 * 1024);
    expect(FORUM_UPLOAD_LIMITS.uploadsPerHour).toBe(10);
    expect(FORUM_UPLOAD_LIMITS.expiresInSeconds).toBe(60);
    expect(Object.keys(FORUM_ALLOWED_MIME_TYPES)).toContain("image/png");
  });
});
