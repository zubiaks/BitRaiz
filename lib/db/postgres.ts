/**
 * BitRaiz
 *
 * Responsabilidade:
 * Implementação de `Dialect` com o pacote `pg`. É o único ficheiro que
 * importa um cliente de base de dados.
 *
 * Ligação preguiçosa: importar este módulo não abre nada. Num sítio estático,
 * a maioria das páginas nunca chega aqui, e abrir uma ligação para não a usar
 * é o género de custo que aparece na fatura da Vercel.
 *
 * Dependências:
 * - pg
 * - lib/db/dialect (contrato)
 */

import "server-only";

import type { Dialect, QueryResult, SqlValue } from "@/lib/db/dialect";

/** O subconjunto do `pg.Pool` que usamos, para não depender dos tipos do pacote. */
type PgClient = {
  query(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
  release(): void;
};

type PgPool = {
  query(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
  connect(): Promise<PgClient>;
  end(): Promise<void>;
};

type PgModule = {
  Pool: new (config: { connectionString: string; max?: number }) => PgPool;
};

function toResult(result: {
  rows: Array<Record<string, unknown>>;
  rowCount: number | null;
}): QueryResult {
  return { rows: result.rows, rowCount: result.rowCount ?? result.rows.length };
}

/**
 * `pg` já entende `string[]` como `text[]` e `Date` como `timestamptz`, e a
 * interface usa `$n` desde o início — não há tradução a fazer. A função existe
 * para o dia em que houver uma: o ponto de conversão fica num sítio só.
 */
function normaliseParams(params: SqlValue[] = []): unknown[] {
  return params.map((value) => value);
}

function dialectOver(pool: PgPool | PgClient): Dialect {
  const isClient = "release" in pool;

  return {
    kind: "postgres",
    async query(sql, params) {
      return toResult(await pool.query(sql, normaliseParams(params)));
    },
    async transaction(fn) {
      // Uma transação sobre um cliente já em transação não é reentrante:
      // devolve o próprio dialect e deixa o `commit` para quem abriu.
      if (isClient) return fn(dialectOver(pool));

      const client = await pool.connect();
      try {
        await client.query("begin");
        const result = await fn(dialectOver(client));
        await client.query("commit");
        return result;
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    },
    async close() {
      // Só o pool global encerra ligações; um cliente dentro de uma transação
      // é libertado no `finally` do `transaction`.
      if (!isClient) await pool.end();
    },
  };
}

let cached: Promise<Dialect> | null = null;

/**
 * Dialect Postgres partilhado pelo processo. Em serverless cada invocação
 * pode ser um processo novo — por isso `max` é pequeno: o pool é do processo,
 * não do servidor.
 */
export function getPostgresDialect(): Promise<Dialect> {
  if (cached) return cached;

  const connectionString = process.env.COMMUNITY_DATABASE_URL;
  if (!connectionString) {
    return Promise.reject(
      new Error(
        "COMMUNITY_DATABASE_URL não está definida. Sem ela não há base de dados — " +
          "as contribuições ficam no ficheiro content/contribuicoes.json.",
      ),
    );
  }

  cached = (async () => {
    try {
      const pg = (await import("pg")) as unknown as PgModule;
      const pool = new pg.Pool({ connectionString, max: 3 });
      return dialectOver(pool);
    } catch (error) {
      cached = null;
      throw error;
    }
  })();

  return cached;
}

/** Só para testes: esquece o dialect em cache. */
export function resetPostgresDialect(): void {
  cached = null;
}
