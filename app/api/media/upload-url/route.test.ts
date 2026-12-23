import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { currentUser } from "@/lib/auth";
import { storageClientFromEnv } from "@/lib/media/storage-client";
import { checkMediaUploadRateLimit } from "@/lib/media/rate-limit";

vi.mock("@/lib/auth", () => ({ currentUser: vi.fn() }));
vi.mock("@/lib/media/storage-client", () => ({
  storageClientFromEnv: vi.fn(),
}));
vi.mock("@/lib/media/rate-limit", () => ({
  checkMediaUploadRateLimit: vi.fn(),
}));

describe("app/api/media/upload-url", () => {
  const storage = {
    presignPut: vi.fn(async () => ({
      url: "https://example.test/put",
      method: "PUT" as const,
      headers: { "Content-Type": "image/png" },
      publicUrl: "https://example.test/public/forum/u/1.png",
    })),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(storageClientFromEnv).mockReturnValue(storage as never);
    vi.mocked(checkMediaUploadRateLimit).mockResolvedValue({
      allowed: true,
      remaining: 9,
      retryAfterSeconds: 0,
    });
  });

  it("401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);
    const res = await POST(
      new NextRequest("http://localhost/api/media/upload-url", {
        method: "POST",
        body: JSON.stringify({ contentType: "image/png", size: 10 }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it("400 JSON inválido", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    const res = await POST(
      new NextRequest("http://localhost/api/media/upload-url", {
        method: "POST",
        body: "not json",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("415 formato inválido", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    const res = await POST(
      new NextRequest("http://localhost/api/media/upload-url", {
        method: "POST",
        body: JSON.stringify({ contentType: "image/svg+xml", size: 10 }),
      }),
    );
    expect(res.status).toBe(415);
  });

  it("413 ficheiro grande", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    const res = await POST(
      new NextRequest("http://localhost/api/media/upload-url", {
        method: "POST",
        body: JSON.stringify({
          contentType: "image/png",
          size: 3 * 1024 * 1024,
        }),
      }),
    );
    expect(res.status).toBe(413);
  });

  it("429 quando rate limit excedido", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    vi.mocked(checkMediaUploadRateLimit).mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 10,
    });
    const res = await POST(
      new NextRequest("http://localhost/api/media/upload-url", {
        method: "POST",
        body: JSON.stringify({ contentType: "image/png", size: 10 }),
      }),
    );
    expect(res.status).toBe(429);
  });

  it("503 quando storage não configurado", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    vi.mocked(storageClientFromEnv).mockReturnValue(null);
    const res = await POST(
      new NextRequest("http://localhost/api/media/upload-url", {
        method: "POST",
        body: JSON.stringify({ contentType: "image/png", size: 10 }),
      }),
    );
    expect(res.status).toBe(503);
  });

  it("200 com presigned url", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    const res = await POST(
      new NextRequest("http://localhost/api/media/upload-url", {
        method: "POST",
        body: JSON.stringify({ contentType: "image/png", size: 10 }),
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.uploadUrl).toBe("https://example.test/put");
    expect(json.method).toBe("PUT");
    expect(json.key).toMatch(/^forum\/u1\//);
  });
});
