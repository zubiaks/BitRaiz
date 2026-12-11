import { afterAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FileContributionStore } from "@/lib/community/stores/file-store";
import { PostgresContributionStore } from "@/lib/community/stores/postgres-store";
import { getContributionStore } from "@/lib/community";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import type { ContributionStore } from "@/lib/community/store";
import type { StoredContribution } from "@/lib/contributions";

const STORE = path.join(process.cwd(), "content", "contribuicoes.json");

/**
 * Um teste que escreve no registo real do projeto é um teste que, um dia,
 * aparece num commit. A implementação de ficheiro trabalha sobre uma cópia
 * temporária; o registo real só é **lido**, no teste que verifica o formato.
 */
const SANDBOX = fs.mkdtempSync(path.join(os.tmpdir(), "bitraiz-contrato-"));
const SANDBOX_STORE = path.join(SANDBOX, "contribuicoes.json");

fs.writeFileSync(
  SANDBOX_STORE,
  `${JSON.stringify({ version: 1, contributions: [] }, null, 2)}\n`,
  "utf8",
);

afterAll(() => {
  fs.rmSync(SANDBOX, { recursive: true, force: true });
});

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
 * Testes de contrato: a mesma bateria corre contra **todas** as
 * implementações. É isto que garante que trocar de armazenamento não muda o
 * comportamento — e é o que faz o Postgres entrar sem confiança cega.
 *
 * O armazenamento de ficheiro trabalha sobre uma cópia temporária do registo;
 * o de Postgres sobre um motor em memória com o esquema migrado. Os dois têm
 * de responder o mesmo.
 */

type Caso = {
  nome: string;
  criar: () => Promise<ContributionStore>;
};

const CASOS: Caso[] = [
  {
    nome: "ficheiro (cópia temporária do registo)",
    criar: async () => new FileContributionStore(SANDBOX_STORE),
  },
  {
    nome: "postgres (motor em memória com o esquema migrado)",
    criar: async () => {
      const db = new MemoryDialect();
      await migrate(db);
      return new PostgresContributionStore(db);
    },
  },
];

describe.each(CASOS)("ContributionStore — $nome", ({ criar }) => {
  it("expõe a interface completa", async () => {
    const store = await criar();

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

  it("list devolve um array ordenado por data, mais recente primeiro", async () => {
    const store = await criar();
    const all = await store.list();

    expect(Array.isArray(all)).toBe(true);

    for (let i = 1; i < all.length; i += 1) {
      expect(all[i - 1].createdAt >= all[i].createdAt).toBe(true);
    }
  });

  it("find devolve null para um id inexistente", async () => {
    const store = await criar();
    expect(await store.find("nao-existe-000")).toBeNull();
  });

  it("add guarda e find devolve a mesma contribuição", async () => {
    const store = await criar();
    const nova = entry({ id: "contrato-add-001" });

    const guardada = await store.add(nova);
    expect(guardada).toEqual(nova);

    const encontrada = await store.find(nova.id);
    expect(encontrada).toEqual(nova);
  });

  it("setStatus muda o estado e devolve null para um id que não existe", async () => {
    const store = await criar();
    const nova = entry({ id: "contrato-status-001" });
    await store.add(nova);

    const aceite = await store.setStatus(nova.id, "Aceite", "2026-12-10");
    expect(aceite?.status).toBe("Aceite");
    expect(aceite?.reviewedAt).toBe("2026-12-10");

    expect(
      await store.setStatus("nao-existe-000", "Aceite", "2026-12-10"),
    ).toBeNull();
  });

  it("list filtra por estado e por tipo", async () => {
    const store = await criar();
    await store.add(
      entry({ id: "contrato-f1-001", type: "erro", status: "Nova" }),
    );
    await store.add(
      entry({ id: "contrato-f2-001", type: "sugestao", status: "Aceite" }),
    );

    const aceites = await store.list({ status: "Aceite" });
    expect(aceites.every((item) => item.status === "Aceite")).toBe(true);

    const sugestoes = await store.list({ type: "sugestao" });
    expect(sugestoes.every((item) => item.type === "sugestao")).toBe(true);

    const ambas = await store.list({ status: "Aceite", type: "sugestao" });
    expect(
      ambas.every(
        (item) => item.type === "sugestao" && item.status === "Aceite",
      ),
    ).toBe(true);
  });

  it("listAccepted nunca inclui dados privados", async () => {
    const store = await criar();
    const accepted = await store.listAccepted();

    for (const item of accepted) {
      expect(item).not.toHaveProperty("email");
      expect(item).not.toHaveProperty("status");
    }
  });

  it("stats tem a mesma forma que a página espera", async () => {
    const store = await criar();
    const stats = await store.stats();

    expect(stats.total).toBeGreaterThanOrEqual(0);
    expect(stats.accepted).toBeGreaterThanOrEqual(0);
    expect(stats.pending).toBeGreaterThanOrEqual(0);
    expect(stats.byType).toHaveLength(4);
    expect(stats.accepted + stats.pending).toBeLessThanOrEqual(stats.total);
    expect(stats.pendingByType).toHaveLength(4);
    expect(
      stats.pendingByType.reduce((total, item) => total + item.count, 0),
    ).toBe(stats.pending);
  });
});

describe("ContributionStore — fábrica", () => {
  it("sem COMMUNITY_DATABASE_URL devolve a implementação de ficheiro", async () => {
    const previous = process.env.COMMUNITY_DATABASE_URL;
    delete process.env.COMMUNITY_DATABASE_URL;

    try {
      const store = await getContributionStore();
      expect(store).toBeInstanceOf(FileContributionStore);
      expect(store.kind).toContain("contribuicoes.json");
    } finally {
      if (previous !== undefined) process.env.COMMUNITY_DATABASE_URL = previous;
    }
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
