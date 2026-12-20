/**
 * BitRaiz
 *
 * Responsabilidade: parsing e normalização seguros dos parâmetros de filtro
 * do fórum, e aplicação desses filtros sobre listas de tópicos em memória.
 *
 * Todo parâmetro inválido ou vazio cai para o padrão sem lançar 400 nem
 * quebrar o SSR de /forum — fail-safe por desenho.
 */

export const FORUM_ESTADOS = ["aberto", "fechado", "resolvido"] as const;
export type ForumEstado = (typeof FORUM_ESTADOS)[number];

export const FORUM_SORTS = [
  "recentes",
  "mais_respostas",
  "sem_resposta",
] as const;
export type ForumSort = (typeof FORUM_SORTS)[number];

export interface ForumFilterQuery {
  nodeId?: string;
  q?: string;
  tag?: string;
  estado?: ForumEstado;
  sort: ForumSort;
}

export interface ForumThreadFilterable {
  nodeId?: string | null;
  title: string;
  body?: string;
  tags?: readonly string[];
  estado?: string;
  status?: string;
  resolved?: boolean;
  repliesCount?: number;
  replies?: unknown[];
  createdAt?: string;
}

const NODE_ID_REGEX = /^[a-zA-Z0-9._:-]{1,64}$/;
const TAG_REGEX = /^[a-zA-Z0-9_-]{1,32}$/;

function cleanParam(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function parseForumFilters(
  searchParams: URLSearchParams,
): ForumFilterQuery {
  const rawNodeId = cleanParam(searchParams.get("nodeId"));
  const nodeId =
    rawNodeId && NODE_ID_REGEX.test(rawNodeId) ? rawNodeId : undefined;

  const rawQ = cleanParam(searchParams.get("q"));
  const q = rawQ ? rawQ.slice(0, 120).toLowerCase() : undefined;

  const rawTag = cleanParam(searchParams.get("tag"))?.toLowerCase();
  const tag = rawTag && TAG_REGEX.test(rawTag) ? rawTag : undefined;

  const rawEstado = cleanParam(searchParams.get("estado"))?.toLowerCase();
  const estado = (FORUM_ESTADOS as readonly string[]).includes(rawEstado ?? "")
    ? (rawEstado as ForumEstado)
    : undefined;

  const rawSort = cleanParam(searchParams.get("sort"))?.toLowerCase();
  const sort: ForumSort = (FORUM_SORTS as readonly string[]).includes(
    rawSort ?? "",
  )
    ? (rawSort as ForumSort)
    : "recentes";

  return { nodeId, q, tag, estado, sort };
}

function resolveThreadEstado(thread: ForumThreadFilterable): string {
  if (thread.resolved === true) return "resolvido";
  const raw = (thread.estado ?? thread.status ?? "aberto").toLowerCase();
  if (raw === "closed" || raw === "fechado") return "fechado";
  if (raw === "resolved" || raw === "resolvido") return "resolvido";
  return "aberto";
}

function resolveRepliesCount(thread: ForumThreadFilterable): number {
  if (typeof thread.repliesCount === "number") return thread.repliesCount;
  return Array.isArray(thread.replies) ? thread.replies.length : 0;
}

export function applyForumFilters<T extends ForumThreadFilterable>(
  threads: readonly T[],
  filters: ForumFilterQuery,
): T[] {
  const filtered = threads.filter((thread) => {
    if (filters.nodeId && thread.nodeId !== filters.nodeId) {
      return false;
    }

    if (filters.estado && resolveThreadEstado(thread) !== filters.estado) {
      return false;
    }

    if (filters.tag) {
      const tags = (thread.tags ?? []).map((t) => t.toLowerCase());
      if (!tags.includes(filters.tag)) return false;
    }

    if (filters.q) {
      const haystack =
        `${thread.title} ${thread.body ?? ""} ${(thread.tags ?? []).join(" ")}`.toLowerCase();
      if (!haystack.includes(filters.q)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  if (filters.sort === "mais_respostas") {
    sorted.sort((a, b) => resolveRepliesCount(b) - resolveRepliesCount(a));
  } else if (filters.sort === "sem_resposta") {
    sorted.sort((a, b) => resolveRepliesCount(a) - resolveRepliesCount(b));
  } else {
    sorted.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  }

  return sorted;
}
