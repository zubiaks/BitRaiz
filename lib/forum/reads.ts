/**
 * BitRaiz
 *
 * Responsabilidade: tipos e interface de armazenamento para leituras de tópico
 * do fórum — quando um utilizador abriu um tópico pela última vez, para
 * calcular o selo "Novo desde a última visita".
 */

export type ThreadReadRecord = {
  userId: string;
  threadSlug: string;
  lastReadAt: string; // ISO 8601
};

export interface ForumReadsStore {
  /** Marca um tópico como lido (upsert idempotente com GREATEST). */
  markThreadRead(input: {
    userId: string;
    threadSlug: string;
    lastReadAt: string;
  }): Promise<ThreadReadRecord>;

  /** Devolve `{ threadSlug: lastReadAt }` para um utilizador. Se `threadSlugs` for dado, filtra apenas esses slugs. */
  listThreadReadsForUser(
    userId: string,
    threadSlugs?: string[],
  ): Promise<Record<string, string>>;

  /** Remove todas as leituras de um utilizador (apagamento de conta). */
  deleteThreadReadsForUser(userId: string): Promise<number>;
}
