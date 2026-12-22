import { describe, expect, it } from "vitest";
import { mediaKey, parseMediaKey } from "./keys";

describe("lib/media/keys", () => {
  it("constrói chave de avatar versionada", () => {
    expect(mediaKey("avatar", "u1", 3, "webp")).toBe("avatars/u1/v3.webp");
  });

  it("constrói chave de assinatura versionada", () => {
    expect(mediaKey("signature", "u2", 1, "png")).toBe("signatures/u2/v1.png");
  });

  it("faz parse de chave válida", () => {
    expect(parseMediaKey("avatars/u1/v3.webp")).toEqual({
      kind: "avatar",
      userId: "u1",
      version: 3,
      ext: "webp",
    });
  });

  it("rejeita chave inválida", () => {
    expect(parseMediaKey("foo/bar.png")).toBeNull();
    expect(parseMediaKey("avatars/u1/vx.webp")).toBeNull();
  });
});
