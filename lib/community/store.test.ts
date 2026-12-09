import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { FileContributionStore } from "@/lib/community/stores/file-store";
import { getContributionStore } from "@/lib/community";
import type { ContributionStore } from "@/lib/community/store";
import type { StoredContribution } from "@/lib/contributions";

const STORE = path.join(process.cwd(), "content", "contribuicoes.json");

function entry(
  overrides: Partial<StoredContribution> = {},
): StoredContribution {
  return {
    id: "contrato-001",
    type: "erro",
    status: "Nova",
    author: "Ana",
    email: "ana@example.com",
    target: "/wiki/linux/permissoes-linux",
    title: "O comando chmod falha em WSL",
    body: "Ao correr chmod 755 num ficheiro montado, o WSL devolve um erro.",
    createdAt: "2026-12-09",
    reviewedAt: "",
    ...overrides,
  };
}

/**
 * Testes de contrato: correm contra a fábrica, não contra uma implementação.
 * Quando entrar o Postgres, este ficheiro é a garantia de que o novo
 * armazenamento cumpre a interface.
 */
describe("ContributionStore (contrato)", () => {
  it("a fábrica devolve um armazenamento com a interface completa", () => {
    const store = getContributionStore();

    expect(typeof store.kind).toBe("string");
    expect(store.kind.length).toBeGreaterThan(0);

    const methods: Array<keyof ContributionStore> = [
      "list",
      "find",
      "add",
      "setStatus",
      "listAccepted",
      "stats",
    ];

    for (const method of methods) {
      expect(typeof store[method]).toBe("function");
    }
  });

  it("a implementação de ficheiro aponta para o registo do projeto", () => {
    expect(new FileContributionStore().kind).toContain("contribuicoes.json");
  });

  it("list devolve um array e respeita a ordem por data", async () => {
    const store = getContributionStore();
    const all = await store.list();

    expect(Array.isArray(all)).toBe(true);

    for (let i = 1; i < all.length; i += 1) {
      expect(all[i - 1].createdAt >= all[i].createdAt).toBe(true);
    }
  });

  it("find devolve null para um id inexistente", async () => {
    const store = getContributionStore();
    expect(await store.find("nao-existe-000")).toBeNull();
  });

  it("listAccepted nunca inclui dados privados", async () => {
    const store = getContributionStore();
    const accepted = await store.listAccepted();

    for (const item of accepted) {
      expect(item).not.toHaveProperty("email");
      expect(item).not.toHaveProperty("status");
    }
  });

  it("stats tem a mesma forma que a página espera", async () => {
    const store = getContributionStore();
    const stats = await store.stats();

    expect(stats.total).toBeGreaterThanOrEqual(0);
    expect(stats.accepted).toBeGreaterThanOrEqual(0);
    expect(stats.pending).toBeGreaterThanOrEqual(0);
    expect(stats.byType).toHaveLength(4);
    expect(stats.accepted + stats.pending).toBeLessThanOrEqual(stats.total);
  });

  it("o ficheiro de registo continua a ser JSON válido", () => {
    const parsed = JSON.parse(fs.readFileSync(STORE, "utf8")) as {
      contributions?: unknown;
    };
    expect(Array.isArray(parsed.contributions)).toBe(true);
  });

  it("a validação rejeita o que o contrato não deve aceitar", async () => {
    const { normalise } = await import("@/lib/contributions");
    expect(normalise({ ...entry(), type: "spam" })).toBeNull();
    expect(normalise({ ...entry(), status: "Publicada" })).toBeNull();
  });
});
