/**
 * BitRaiz
 *
 * Responsabilidade:
 * Tipos e validação das contribuições da comunidade. Não lê nem escreve
 * nada — isso é o armazenamento, em lib/community/.
 *
 * Esta separação existe para que a validação seja usada em três sítios
 * diferentes sem duplicação: na API, no armazenamento de ficheiro e nos
 * testes.
 *
 * Dependências:
 * - nenhuma
 *
 * Utilizado por:
 * - lib/community/stores/file-store.ts
 * - lib/community/stores/postgres-store.ts
 * - app/api/contribuicoes/route.ts
 * - tests/contributions.test.ts
 *
 * Regras:
 * - `email` nunca sai desta camada para a interface pública
 * - Tipos e estados inválidos são descartados, não corrigidos
 */

export const CONTRIBUTION_TYPES = [
  "erro",
  "sugestao",
  "artigo",
  "correcao",
] as const;

export const CONTRIBUTION_STATUSES = ["Nova", "Aceite", "Arquivada"] as const;

export const CONTRIBUTION_LIMITS = {
  id: 40,
  author: 60,
  email: 200,
  target: 200,
  titleMin: 5,
  titleMax: 120,
  bodyMin: 20,
  bodyMax: 4000,
} as const;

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

const TYPE_LABELS: Record<ContributionType, string> = {
  erro: "Erro encontrado",
  sugestao: "Sugestão",
  artigo: "Proposta de artigo",
  correcao: "Correção de conteúdo",
};

export function typeLabel(type: ContributionType): string {
  return Object.hasOwn(TYPE_LABELS, type) ? TYPE_LABELS[type] : "Contribuição";
}

function asString(value: unknown, max = 2000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function normaliseDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value !== "string") return "";

  const candidate = value.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(candidate)) return "";
  if (Number.isNaN(Date.parse(`${candidate}T00:00:00Z`))) return "";

  return candidate;
}

export function isContributionType(value: unknown): value is ContributionType {
  return CONTRIBUTION_TYPES.includes(value as ContributionType);
}

export function isContributionStatus(
  value: unknown,
): value is ContributionStatus {
  return CONTRIBUTION_STATUSES.includes(value as ContributionStatus);
}

/**
 * Normaliza uma entrada armazenada. Devolve `null` se a entrada for
 * inválida — preferimos perder uma contribuição malformada a publicar
 * algo que não cumpre as regras.
 */
export function normalise(raw: unknown): StoredContribution | null {
  if (!raw || typeof raw !== "object") return null;
  const entry = raw as Record<string, unknown>;

  const id = asString(entry.id, CONTRIBUTION_LIMITS.id);
  const type = entry.type;
  const status = entry.status ?? "Nova";

  if (!id || !isContributionType(type) || !isContributionStatus(status)) {
    return null;
  }

  const title = asString(entry.title, CONTRIBUTION_LIMITS.titleMax);
  const body = asString(entry.body, CONTRIBUTION_LIMITS.bodyMax);

  if (!title || !body) return null;

  const createdAt = normaliseDate(entry.createdAt);
  if (!createdAt) return null;

  return {
    id,
    type,
    status,
    author: asString(entry.author, CONTRIBUTION_LIMITS.author) || "Anónimo",
    email: (() => {
      const value = asString(entry.email, CONTRIBUTION_LIMITS.email);
      if (!value) return "";
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : "";
    })(),
    target: asString(entry.target, CONTRIBUTION_LIMITS.target),
    title,
    body,
    createdAt,
    reviewedAt: normaliseDate(entry.reviewedAt),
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
