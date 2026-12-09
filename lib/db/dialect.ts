/**
 * BitRaiz
 *
 * Responsabilidade:
 * O único ponto do projeto que conhece SQL. Tudo o resto — páginas, rotas,
 * adaptadores — fala com esta interface e nunca com um cliente de base de
 * dados.
 *
 * Porquê uma interface e não `pg` diretamente:
 * - o SQL testa-se sem servidor nenhum (ver `memory.ts`), e por isso as
 *   migrações e os adaptadores correm na CI como tudo o resto;
 * - trocar de Postgres para outro motor é um ficheiro novo, não uma revisão
 *   de todos os adaptadores (ADR-014).
 *
 * Dependências:
 * - nenhuma
 *
 * Utilizado por:
 * - lib/db/postgres.ts              (implementação com `pg`)
 * - lib/db/memory.ts                (implementação de teste)
 * - lib/db/migrate.ts               (corre migrações)
 * - lib/community/stores/postgres-store.ts
 */

/**
 * Tipos de parâmetro aceites. `Date` é sempre `timestamptz`; um array de
 * strings é `text[]`.
 */
export type SqlValue = string | number | boolean | Date | null | string[];

export type QueryResult = {
  rows: Array<Record<string, unknown>>;
  /** Linhas afetadas — para `insert`/`update`/`delete`. */
  rowCount: number;
};

/**
 * Uma ligação. Deliberadamente pequena: três métodos resolvem tudo o que o
 * projeto faz hoje, e um método a mais é um método a testar em duas
 * implementações.
 */
export interface Dialect {
  /** Identifica a implementação nos logs e nos erros. */
  readonly kind: string;

  /** Executa SQL e devolve as linhas. Placeholders: `$1`, `$2`, … */
  query(sql: string, params?: SqlValue[]): Promise<QueryResult>;

  /**
   * Executa uma função dentro de uma transação. Se `fn` lançar, tudo o que
   * ela fez é revertido. Uma transação aberta por fora não é reentrante —
   * quem chama aninha pede uma transação de cada vez.
   */
  transaction<T>(fn: (tx: Dialect) => Promise<T>): Promise<T>;

  /** Liberta ligações. Idempotente. */
  close(): Promise<void>;
}
