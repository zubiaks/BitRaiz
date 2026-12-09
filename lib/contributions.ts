/**
 * Camada Zero
 *
 * Responsabilidade:
 * Ler, validar e filtrar as contribuições da comunidade
 * guardadas em content/contribuicoes.json.
 *
 * Dependências:
 * - node:fs/promises
 * - server-only
 *
 * Utilizado por:
 * - app/contribuir/page.tsx
 * - app/contribuir/mural/page.tsx
 * - app/api/contribuicoes/route.ts
 *
 * Regras:
 * - `email` nunca sai desta camada para a interface pública
 * - Só as contribuições com estado "Aceite" aparecem no mural
 * - Tipos e estados inválidos são descartados, não corrigidos
 */

import "server-only";

import fs from "node:fs/promises";
import path from "node:path";

export const CONTRIBUTION_TYPES = [
  "erro",
  "sugestao",
  "artigo",
  "correcao",
] as const;

export const CONTRIBUTION_STATUSES = ["Nova", "Aceite", "Arquivada"] as const;

export type ContributionType = (typeof CONTRIBUTION_TYPES)[number];
export type ContributionStatus = (typeof CONTRIBUTION_STATUSES)[number];

/** Contribuição completa — uso interno. Contém o e-mail. */
export type StoredContribution = {
  id: string;
  type: ContributionType;
  status: ContributionStatus;
  author: string;
  email: string;
  target: string;
  title: string;
  body: string;
  createdAt: string;
  reviewedAt: string;
};

/** Contribuição pública — sem e-mail, sem estado interno de revisão. */
export type PublicContribution = {
  id: string;
  type: ContributionType;
  author: string;
  target: string;
  title: string;
  body: string;
  createdAt: string;
};

const STORE = path.join(process.cwd(), "content", "contribuicoes.json");

const TYPE_LABELS: Record<ContributionType, string> = {
  erro: "Erro encontrado",
  sugestao: "Sugestão",
  artigo: "Proposta de artigo",
  correcao: "Correção de conteúdo",
};

export function typeLabel(type: ContributionType): string {
  return TYPE_LABELS[type];
}

function asString(value: unknown, max = 2000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function isType(value: unknown): value is ContributionType {
  return CONTRIBUTION_TYPES.includes(value as ContributionType);
}

function isStatus(value: unknown): value is ContributionStatus {
  return CONTRIBUTION_STATUSES.includes(value as ContributionStatus);
}

/**
 * Normaliza uma entrada do ficheiro. Devolve `null` se a entrada for
 * inválida — preferimos perder uma contribuição malformada a publicar
 * algo que não cumpre as regras.
 */
export function normalise(raw: unknown): StoredContribution | null {
  if (!raw || typeof raw !== "object") return null;
  const entry = raw as Record<string, unknown>;

  const id = asString(entry.id, 40);
  const type = entry.type;
  const status = entry.status ?? "Nova";

  if (!id || !isType(type) || !isStatus(status)) return null;

  const title = asString(entry.title, 120);
  const body = asString(entry.body, 4000);

  if (!title || !body) return null;

  return {
    id,
    type,
    status,
    author: asString(entry.author, 60) || "Anónimo",
    email: asString(entry.email, 200),
    target: asString(entry.target, 200),
    title,
    body,
    createdAt: asString(entry.createdAt, 10),
    reviewedAt: asString(entry.reviewedAt, 10),
  };
}

/** Remove o e-mail e o estado interno antes de chegar à interface. */
export function toPublic(entry: StoredContribution): PublicContribution {
  return {
    id: entry.id,
    type: entry.type,
    author: entry.author,
    target: entry.target,
    title: entry.title,
    body: entry.body,
    createdAt: entry.createdAt,
  };
}

export async function getContributions(): Promise<StoredContribution[]> {
  try {
    const source = await fs.readFile(STORE, "utf8");
    const parsed = JSON.parse(source) as { contributions?: unknown[] };
    const list = Array.isArray(parsed.contributions)
      ? parsed.contributions
      : [];

    return list
      .map(normalise)
      .filter((entry): entry is StoredContribution => entry !== null)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || error instanceof SyntaxError) return [];
    throw error;
  }
}

/** Contribuições aceites, sem dados privados, prontas para o mural. */
export async function getAcceptedContributions(): Promise<
  PublicContribution[]
> {
  const all = await getContributions();
  return all.filter((entry) => entry.status === "Aceite").map(toPublic);
}

export async function getContributionStats() {
  const all = await getContributions();

  return {
    total: all.length,
    accepted: all.filter((entry) => entry.status === "Aceite").length,
    pending: all.filter((entry) => entry.status === "Nova").length,
    byType: CONTRIBUTION_TYPES.map((type) => ({
      type,
      label: TYPE_LABELS[type],
      count: all.filter((entry) => entry.type === type).length,
    })),
  };
}
