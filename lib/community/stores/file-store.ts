/**
 * BitRaiz
 *
 * Responsabilidade:
 * Implementação do contrato ContributionStore sobre o ficheiro
 * content/contribuicoes.json.
 *
 * É a implementação atual. Quando existir base de dados, entra um
 * postgres-store.ts ao lado e só a fábrica muda (lib/community/index.ts).
 *
 * Dependências:
 * - node:fs/promises
 * - lib/contributions (normalise, toPublic, typeLabel)
 * - lib/community/store (contrato)
 */

import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  CONTRIBUTION_TYPES,
  normalise,
  toPublic,
  typeLabel,
  type ContributionStatus,
  type PublicContribution,
  type StoredContribution,
} from "@/lib/contributions";
import type {
  ContributionQuery,
  ContributionStats,
  ContributionStore,
} from "@/lib/community/store";

/** Registo por omissão: o ficheiro versionado do projeto. */
const DEFAULT_STORE = path.join(process.cwd(), "content", "contribuicoes.json");

type FileShape = {
  version?: number;
  contributions?: unknown[];
};

async function readFile(file: string): Promise<FileShape> {
  try {
    const source = await fs.readFile(file, "utf8");
    return JSON.parse(source) as FileShape;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || error instanceof SyntaxError) return {};
    throw error;
  }
}

async function writeFile(file: string, store: FileShape): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tempFile = `${file}.${randomUUID()}.tmp`;
  await fs.writeFile(
    tempFile,
    `${JSON.stringify({ version: 1, ...store }, null, 2)}\n`,
    "utf8",
  );
  await fs.rename(tempFile, file);
}

function readAll(store: FileShape): StoredContribution[] {
  const list = Array.isArray(store.contributions) ? store.contributions : [];
  return list
    .map(normalise)
    .filter((entry): entry is StoredContribution => entry !== null);
}

export class FileContributionStore implements ContributionStore {
  readonly kind = "file:content/contribuicoes.json";

  /**
   * `file` existe para os testes poderem trabalhar sobre uma cópia. Um teste
   * que escreve no registo do projeto é um teste que acaba num commit.
   */
  constructor(private readonly file: string = DEFAULT_STORE) {}

  async list(query: ContributionQuery = {}): Promise<StoredContribution[]> {
    const all = readAll(await readFile(this.file));

    return all
      .filter((entry) => !query.status || entry.status === query.status)
      .filter((entry) => !query.type || entry.type === query.type)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async find(id: string): Promise<StoredContribution | null> {
    if (!id.trim()) return null;
    const all = readAll(await readFile(this.file));
    return all.find((entry) => entry.id === id) ?? null;
  }

  async add(entry: StoredContribution): Promise<StoredContribution> {
    const store = await readFile(this.file);
    const existing = Array.isArray(store.contributions)
      ? store.contributions
      : [];

    await writeFile(this.file, {
      version: store.version ?? 1,
      contributions: [...existing, entry],
    });

    return entry;
  }

  async setStatus(
    id: string,
    status: ContributionStatus,
    reviewedAt: string,
  ): Promise<StoredContribution | null> {
    if (!id.trim()) return null;

    const store = await readFile(this.file);
    const existing = Array.isArray(store.contributions)
      ? store.contributions
      : [];

    let updated: StoredContribution | null = null;

    const next = existing.map((raw) => {
      const entry = normalise(raw);
      if (!entry || entry.id !== id) return raw;
      updated = { ...entry, status, reviewedAt };
      return updated;
    });

    if (!updated) return null;

    await writeFile(this.file, {
      version: store.version ?? 1,
      contributions: next,
    });
    return updated;
  }

  async listAccepted(): Promise<PublicContribution[]> {
    const all = readAll(await readFile(this.file));
    return all
      .filter((entry) => entry.status === "Aceite")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublic);
  }

  async stats(): Promise<ContributionStats> {
    const all = readAll(await readFile(this.file));

    return {
      total: all.length,
      accepted: all.filter((entry) => entry.status === "Aceite").length,
      pending: all.filter((entry) => entry.status === "Nova").length,
      byType: CONTRIBUTION_TYPES.map((type) => ({
        type,
        label: typeLabel(type),
        count: all.filter((entry) => entry.type === type).length,
      })),
      pendingByType: CONTRIBUTION_TYPES.map((type) => ({
        type,
        label: typeLabel(type),
        count: all.filter(
          (entry) => entry.status === "Nova" && entry.type === type,
        ).length,
      })),
    };
  }
}
