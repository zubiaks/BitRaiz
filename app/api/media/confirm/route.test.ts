import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { currentUser } from "@/lib/auth";
import { storageClientFromEnv } from "@/lib/media/storage-client";

vi.mock("@/lib/auth", () => ({ currentUser: vi.fn() }));
vi.mock("@/lib/media/storage-client", () => ({
  storageClientFromEnv: vi.fn(),
}));

describe("app/api/media/confirm", () => {
  const storage = {
    verifyImage: vi.fn(),
    delete: vi.fn(async () => {}),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(storageClientFromEnv).mockReturnValue(storage as never);
    process.env.AWS_ENDPOINT_URL_S3 = "https://example.storage.neon.tech";
    process.env.NEON_MEDIA_BUCKET = "media";
  });

  it("401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);
    const res = await POST(
      new NextRequest("http://localhost/api/media/confirm", {
        method: "POST",
        body: JSON.stringify({ key: "forum/u/1.png" }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it("403 chave de outro utilizador", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    const res = await POST(
      new NextRequest("http://localhost/api/media/confirm", {
        method: "POST",
        body: JSON.stringify({ key: "forum/u2/1.png" }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it("422 quando imagem inválida (e apaga)", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    storage.verifyImage.mockResolvedValue(null);
    const key = "forum/u1/00000000-0000-0000-0000-000000000000.png".replace(
      "00000000-0000-0000-0000-000000000000",
      "11111111-2222-3333-4444-555555555555",
    );
    const res = await POST(
      new NextRequest("http://localhost/api/media/confirm", {
        method: "POST",
        body: JSON.stringify({ key }),
      }),
    );
    expect(res.status).toBe(422);
    expect(storage.delete).toHaveBeenCalled();
  });

  it("200 quando válida", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    const key = "forum/u1/11111111-2222-3333-4444-555555555555.png";
    storage.verifyImage.mockResolvedValue({
      contentType: "image/png",
      size: 10,
      mime: "image/png",
    });
    const res = await POST(
      new NextRequest("http://localhost/api/media/confirm", {
        method: "POST",
        body: JSON.stringify({ key }),
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.url).toContain(key);
    expect(json.key).toBe(key);
  });

  it("503 quando storage não configurado", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u1" } as never);
    vi.mocked(storageClientFromEnv).mockReturnValue(null);
    const res = await POST(
      new NextRequest("http://localhost/api/media/confirm", {
        method: "POST",
        body: JSON.stringify({
          key: "forum/u1/11111111-2222-3333-4444-555555555555.png",
        }),
      }),
    );
    expect(res.status).toBe(503);
  });
});
