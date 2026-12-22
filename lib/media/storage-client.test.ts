import { describe, expect, it } from "vitest";
import { InMemoryStorageClient } from "./storage-client";

describe("lib/media InMemoryStorageClient", () => {
  it("put/get/delete/exist", async () => {
    const c = new InMemoryStorageClient();
    const r = await c.put({
      key: "avatars/u/v1.webp",
      contentType: "image/webp",
      body: Buffer.from("x"),
    });
    expect(r.url).toBe("memory://avatars/u/v1.webp");
    expect(await c.exists("avatars/u/v1.webp")).toBe(true);
    expect(c.get("avatars/u/v1.webp")?.body.toString()).toBe("x");
    await c.delete("avatars/u/v1.webp");
    expect(await c.exists("avatars/u/v1.webp")).toBe(false);
  });
});
