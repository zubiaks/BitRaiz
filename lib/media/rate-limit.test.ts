import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  checkMediaUploadRateLimit,
  resetMediaRateLimitStoreForTests,
} from "./rate-limit";
import { FORUM_UPLOAD_LIMITS } from "./upload-config";

describe("lib/media/rate-limit", () => {
  beforeEach(() => {
    resetMediaRateLimitStoreForTests();
    delete process.env.COMMUNITY_DATABASE_URL;
  });

  afterEach(() => {
    resetMediaRateLimitStoreForTests();
  });

  it("allows up to the hourly limit per user", async () => {
    for (let i = 0; i < FORUM_UPLOAD_LIMITS.uploadsPerHour; i++) {
      const result = await checkMediaUploadRateLimit("u1");
      expect(result.allowed).toBe(true);
    }
    const blocked = await checkMediaUploadRateLimit("u1");
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("keeps independent counters per user", async () => {
    for (let i = 0; i < FORUM_UPLOAD_LIMITS.uploadsPerHour; i++) {
      await checkMediaUploadRateLimit("u1");
    }
    const u2 = await checkMediaUploadRateLimit("u2");
    expect(u2.allowed).toBe(true);
  });

  it("reports remaining correctly", async () => {
    const first = await checkMediaUploadRateLimit("u3");
    expect(first.remaining).toBe(FORUM_UPLOAD_LIMITS.uploadsPerHour - 1);
  });
});
