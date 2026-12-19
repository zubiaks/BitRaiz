import { describe, expect, it } from "vitest";
import { isStepUpFresh, STEP_UP_MS } from "@/lib/auth/step-up";

const NOW = Date.parse("2026-01-01T12:00:00.000Z");

describe("isStepUpFresh", () => {
  it("aceita sessão autenticada há menos de 15 minutos", () => {
    const authenticatedAt = new Date(NOW - 14 * 60 * 1000).toISOString();
    expect(isStepUpFresh({ authenticatedAt }, NOW)).toBe(true);
  });

  it("recusa sessão autenticada há 15 minutos ou mais", () => {
    const authenticatedAt = new Date(NOW - STEP_UP_MS).toISOString();
    expect(isStepUpFresh({ authenticatedAt }, NOW)).toBe(false);
  });

  it("recusa data inválida", () => {
    expect(isStepUpFresh({ authenticatedAt: "não é data" }, NOW)).toBe(false);
  });
});
