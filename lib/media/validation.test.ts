import { describe, expect, it } from "vitest";
import { detectMime } from "./validation";

describe("lib/media/validation detectMime", () => {
  it("detecta PNG", () => {
    const buf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(detectMime(buf)).toBe("image/png");
  });

  it("detecta JPEG", () => {
    const buf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(detectMime(buf)).toBe("image/jpeg");
  });

  it("detecta WEBP", () => {
    const buf = Buffer.from("RIFF....WEBP", "ascii");
    expect(detectMime(buf)).toBe("image/webp");
  });

  it("rejeita bytes arbitrários", () => {
    const buf = Buffer.from("not an image", "ascii");
    expect(detectMime(buf)).toBeNull();
  });

  it("rejeita AVIF sem ftyp/avif", () => {
    const buf = Buffer.from([
      0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
    ]);
    expect(detectMime(buf)).toBeNull();
  });
});
