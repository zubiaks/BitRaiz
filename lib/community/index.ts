/**
 * Camada Zero
 *
 * Responsabilidade:
 * Ponto de entrada único para a comunidade. Escolhe a implementação do
 * armazenamento e expõe funções estáveis para páginas, rotas e scripts.
 *
 * Regra (ADR-005): nada fora de lib/ fala com o armazenamento. Trocar de
 * ficheiro JSON para Postgres muda a fábrica e mais nada.
 *
 * Dependências:
 * - lib/community/store (contrato)
 * - lib/community/stores/file-store (implementação atual)
 *
 * Utilizado por:
 * - app/contribuir/page.tsx
 * - app/contribuir/mural/page.tsx
 * - app/api/contribuicoes/route.ts
 */

import "server-only";

import type {
  PublicContribution,
  StoredContribution,
} from "@/lib/contributions";
import type {
  ContributionQuery,
  ContributionStats,
  ContributionStore,
} from "@/lib/community/store";
import { FileContributionStore } from "@/lib/community/stores/file-store";

/**
 * Fábrica. Hoje devolve sempre a implementação de ficheiro.
 *
 * Quando existir `COMMUNITY_DATABASE_URL`, é aqui que entra o Postgres — sem
 * tocar em nenhuma página:
 *
 *   if (process.env.COMMUNITY_DATABASE_URL) return new PostgresContributionStore();
 */
export function getContributionStore(): ContributionStore {
  return new FileContributionStore();
}

// ── Funções públicas. As assinaturas já existiam na 0.6.0 e mantêm-se.

export async function getContributions(
  query?: ContributionQuery,
): Promise<StoredContribution[]> {
  return getContributionStore().list(query);
}

export async function getContribution(
  id: string,
): Promise<StoredContribution | null> {
  return getContributionStore().find(id);
}

export async function getAcceptedContributions(): Promise<
  PublicContribution[]
> {
  return getContributionStore().listAccepted();
}

export async function getContributionStats(): Promise<ContributionStats> {
  return getContributionStore().stats();
}

export async function addContribution(
  entry: StoredContribution,
): Promise<StoredContribution> {
  return getContributionStore().add(entry);
}
