/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contrato de armazenamento das contribuições da comunidade.
 *
 * A interface existe para que a implementação possa mudar — ficheiro JSON
 * hoje, Postgres amanhã — sem que nenhuma página, rota ou componente tenha
 * de ser tocado. Ver docs/tecnico/DECISOES-ARQUITETURA.md (ADR-004, ADR-005).
 *
 * Dependências:
 * - nenhuma (só tipos)
 *
 * Utilizado por:
 * - lib/community/contributions.ts        (ponto de entrada público)
 * - lib/community/stores/file-store.ts    (implementação atual)
 * - lib/community/stores/*.ts             (implementações futuras)
 */

import type {
  ContributionStatus,
  ContributionType,
  PublicContribution,
  StoredContribution,
} from "@/lib/contributions";

/** Filtro de listagem. Sem filtro devolve tudo, mais recente primeiro. */
export type ContributionQuery = {
  status?: ContributionStatus;
  type?: ContributionType;
};

export type ContributionStats = {
  total: number;
  accepted: number;
  pending: number;
  byType: Array<{ type: ContributionType; label: string; count: number }>;
  pendingByType: Array<{
    type: ContributionType;
    label: string;
    count: number;
  }>;
};

/**
 * Contrato mínimo. Qualquer armazenamento — ficheiro, base de dados, API
 * externa — tem de o cumprir por inteiro.
 */
export interface ContributionStore {
  /** Identifica a implementação nos logs e nos erros. */
  readonly kind: string;

  /** Lista contribuições, opcionalmente filtradas. */
  list(query?: ContributionQuery): Promise<StoredContribution[]>;

  /** Devolve uma contribuição pelo id, ou `null`. */
  find(id: string): Promise<StoredContribution | null>;

  /** Acrescenta uma contribuição já validada. */
  add(entry: StoredContribution): Promise<StoredContribution>;

  /** Muda o estado de revisão. `Arquivada` nunca apaga. */
  setStatus(
    id: string,
    status: ContributionStatus,
    reviewedAt: string,
  ): Promise<StoredContribution | null>;

  /**
   * Contribuições aceites, sem dados privados. A implementação pode
   * filtrar no motor (SQL `where`) em vez de em memória.
   */
  listAccepted(): Promise<PublicContribution[]>;

  /** Contagens para a página de contribuição. */
  stats(): Promise<ContributionStats>;
}
