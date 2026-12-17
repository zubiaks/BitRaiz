import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  CONTRIBUTION_STATUSES,
  CONTRIBUTION_TYPES,
  normalise,
  toPublic,
  typeLabel,
} from "@/lib/contributions";

const STORE = path.join(process.cwd(), "content", "contribuicoes.json");

function valid(overrides: Record<string, unknown> = {}) {
  return {
    id: "abc-123",
    type: "erro",
    status: "Aceite",
    author: "Ana",
    email: "ana@example.com",
    target: "/wiki/linux/permissoes-linux",
    title: "O comando chmod falha em WSL",
    body: "Ao correr chmod 755 num ficheiro montado, o WSL devolve um erro.",
    createdAt: "2026-12-09",
    reviewedAt: "2026-12-10",
    ...overrides,
  };
}

describe("lib/contributions", () => {
  it("o ficheiro de contribuições existe e é JSON válido", () => {
    const source = fs.readFileSync(STORE, "utf8");
    const parsed = JSON.parse(source) as { contributions?: unknown };
    expect(Array.isArray(parsed.contributions)).toBe(true);
  });

  it("aceita uma contribuição completa", () => {
    const entry = normalise(valid());
    expect(entry).not.toBeNull();
    expect(entry?.id).toBe("abc-123");
    expect(entry?.status).toBe("Aceite");
  });

  it("normaliza timestamps ISO para YYYY-MM-DD", () => {
    const entry = normalise(
      valid({
        createdAt: "2026-12-09T14:30:00.000Z",
        reviewedAt: "2026-12-10T09:15:00.000Z",
      }),
    );
    expect(entry?.createdAt).toBe("2026-12-09");
    expect(entry?.reviewedAt).toBe("2026-12-10");
  });

  it("rejeita datas createdAt inválidas ou em falta", () => {
    expect(normalise(valid({ createdAt: "" }))).toBeNull();
    expect(normalise(valid({ createdAt: "invalida" }))).toBeNull();
    expect(normalise(valid({ createdAt: "2026-99-99" }))).toBeNull();
  });

  it("assume o estado Nova quando não é indicado", () => {
    const entry = normalise(valid({ status: undefined }));
    expect(entry?.status).toBe(CONTRIBUTION_STATUSES[0]);
  });

  it("rejeita tipos desconhecidos", () => {
    expect(normalise(valid({ type: "spam" }))).toBeNull();
  });

  it("rejeita estados desconhecidos", () => {
    expect(normalise(valid({ status: "Publicada" }))).toBeNull();
  });

  it("rejeita entradas sem id, título ou corpo", () => {
    expect(normalise(valid({ id: "" }))).toBeNull();
    expect(normalise(valid({ title: "" }))).toBeNull();
    expect(normalise(valid({ body: "" }))).toBeNull();
  });

  it("rejeita valores que não são objetos", () => {
    expect(normalise(null)).toBeNull();
    expect(normalise("texto")).toBeNull();
    expect(normalise(42)).toBeNull();
  });

  it("corta textos acima do limite em vez de os publicar inteiros", () => {
    const entry = normalise(valid({ title: "a".repeat(500) }));
    expect(entry?.title).toHaveLength(120);
  });

  it("usa Anónimo quando não há autor", () => {
    expect(normalise(valid({ author: "" }))?.author).toBe("Anónimo");
  });

  it("nunca expõe o e-mail na versão pública", () => {
    const entry = normalise(valid());
    expect(entry).not.toBeNull();
    const publicEntry = toPublic(entry!);
    expect(JSON.stringify(publicEntry)).not.toContain("ana@example.com");
    expect(publicEntry).not.toHaveProperty("email");
    expect(publicEntry).not.toHaveProperty("status");
    expect(publicEntry).not.toHaveProperty("reviewedAt");
  });

  it("dá um rótulo legível a cada tipo", () => {
    for (const type of CONTRIBUTION_TYPES) {
      expect(typeLabel(type).length).toBeGreaterThan(3);
    }
  });
});
