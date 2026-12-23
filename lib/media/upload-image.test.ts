import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uploadForumImageFile } from "./upload-image";

describe("lib/media/upload-image", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects an unsupported mime type", async () => {
    const file = new File(["x"], "a.txt", { type: "text/plain" });
    await expect(uploadForumImageFile(file)).rejects.toThrow();
  });

  it("rejects an empty file", async () => {
    const file = new File([], "a.png", { type: "image/png" });
    await expect(uploadForumImageFile(file)).rejects.toThrow();
  });

  it("rejects an oversized file", async () => {
    const big = new Uint8Array(2 * 1024 * 1024 + 1);
    const file = new File([big], "a.png", { type: "image/png" });
    await expect(uploadForumImageFile(file)).rejects.toThrow();
  });

  it("presign -> put -> confirm happy path", async () => {
    const file = new File(["x"], "a.png", { type: "image/png" });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          uploadUrl: "https://put",
          method: "PUT",
          headers: { "Content-Type": "image/png" },
          key: "forum/u/1.png",
        }),
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          url: "https://public/forum/u/1.png",
          key: "forum/u/1.png",
          size: 1,
          contentType: "image/png",
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadForumImageFile(file);
    expect(result.url).toBe("https://public/forum/u/1.png");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("falls back to the proxy when PUT fails", async () => {
    const file = new File(["x"], "a.png", { type: "image/png" });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          uploadUrl: "https://put",
          method: "PUT",
          headers: { "Content-Type": "image/png" },
          key: "forum/u/1.png",
        }),
      })
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          url: "https://proxy/u.png",
          key: "forum/u/proxy.png",
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadForumImageFile(file);
    expect(result.url).toBe("https://proxy/u.png");
  });
});
