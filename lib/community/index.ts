/**
 * BitRaiz
 *
 * Responsabilidade:
 * Escolhe a implementação do armazenamento — ficheiro hoje, Postgres quando
 * `COMMUNITY_DATABASE_URL` existe — e expõe funções estáveis para páginas,
 * rotas e scripts.
 *
 * Regra (ADR-005): nada fora de lib/ fala com o armazenamento. Trocar de
 * ficheiro JSON para Postgres muda esta fábrica e mais nada.
 *
 * Dependências:
 * - lib/community/store (contrato)
 * - lib/community/stores/file-store (sem base de dados)
 * - lib/community/stores/postgres-store (com base de dados)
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
 * `true` quando há base de dados configurada. A rota usa isto para decidir se
 * tenta guardar em produção; as páginas para escolher entre revalidar e não.
 */
export function hasDatabase(): boolean {
  return Boolean(process.env.COMMUNITY_DATABASE_URL);
}

/**
 * Fábrica. Sem `COMMUNITY_DATABASE_URL` devolve a implementação de ficheiro,
 * que é o que a plataforma usou até à 0.9.0 e continua a servir de recurso
 * para desenvolvimento local sem infraestrutura.
 */
export async function getContributionStore(): Promise<ContributionStore> {
  if (!hasDatabase()) return new FileContributionStore();

  // Importação dinâmica: sem base de dados, o `pg` nem chega a ser carregado.
  const [{ getPostgresDialect }, { PostgresContributionStore }] =
    await Promise.all([
      import("@/lib/db/postgres"),
      import("@/lib/community/stores/postgres-store"),
    ]);

  return new PostgresContributionStore(await getPostgresDialect());
}

// ── Funções públicas. As assinaturas já existiam na 0.6.0 e mantêm-se.

export async function getContributions(
  query?: ContributionQuery,
): Promise<StoredContribution[]> {
  return (await getContributionStore()).list(query);
}

export async function getContribution(
  id: string,
): Promise<StoredContribution | null> {
  return (await getContributionStore()).find(id);
}

export async function getAcceptedContributions(): Promise<
  PublicContribution[]
> {
  return (await getContributionStore()).listAccepted();
}

export async function getContributionStats(): Promise<ContributionStats> {
  return (await getContributionStore()).stats();
}

export async function addContribution(
  entry: StoredContribution,
): Promise<StoredContribution> {
  return (await getContributionStore()).add(entry);
}

export async function setContributionStatus(
  id: string,
  status: StoredContribution["status"],
  reviewedAt: string,
): Promise<StoredContribution | null> {
  return (await getContributionStore()).setStatus(id, status, reviewedAt);
}
