/**
 * BitRaiz
 *
 * Responsabilidade:
 * Implementação do contrato `ContributionStore` sobre Postgres.
 *
 * Substitui `file-store.ts` quando `COMMUNITY_DATABASE_URL` existe. A interface
 * é a mesma, e os testes de contrato em `lib/community/store.test.ts` correm
 * contra as duas — é assim que se sabe que a troca não parte nada.
 *
 * Notas de desenho:
 * - Os ids continuam a ser `text`: os que existem no ficheiro são do tipo
 *   `lq3k9-4f2a1` e mudá-los partia qualquer link para o mural.
 * - As datas continuam a ser `date` e não `timestamptz`: a interface devolve
 *   `YYYY-MM-DD` e a página formata-a. Guardar hora para depois a deitar fora
 *   é uma conversão a mais para errar.
 * - `listAccepted` filtra no motor (`where status = 'Aceite'`) e projeta só as
 *   colunas públicas: o e-mail nunca chega a sair da base de dados.
 *
 * Dependências:
 * - lib/db/dialect (contrato)
 * - lib/contributions (tipos, rótulos)
 * - lib/community/store (contrato)
 */

import "server-only";

import {
  CONTRIBUTION_TYPES,
  typeLabel,
  type ContributionStatus,
  type ContributionType,
  type PublicContribution,
  type StoredContribution,
} from "@/lib/contributions";
import type {
  ContributionQuery,
  ContributionStats,
  ContributionStore,
} from "@/lib/community/store";
import type { Dialect } from "@/lib/db/dialect";

/** Colunas que formam uma contribuição completa, na ordem em que se leem. */
const COLUMNS = [
  "id",
  "type",
  "status",
  "author_name",
  "author_email",
  "target",
  "title",
  "body",
  "created_at",
  "reviewed_at",
].join(", ");

/** Datas vêm como `Date` (se o driver as converter) ou como texto. */
function toDateText(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function toEntry(row: Record<string, unknown>): StoredContribution {
  return {
    id: String(row.id),
    type: row.type as ContributionType,
    status: row.status as ContributionStatus,
    author: String(row.author_name ?? "Anónimo"),
    email: String(row.author_email ?? ""),
    target: String(row.target ?? ""),
    title: String(row.title),
    body: String(row.body),
    createdAt: toDateText(row.created_at),
    reviewedAt: toDateText(row.reviewed_at),
  };
}

export class PostgresContributionStore implements ContributionStore {
  readonly kind = "postgres:contributions";

  constructor(private readonly db: Dialect) {}

  async list(query: ContributionQuery = {}): Promise<StoredContribution[]> {
    const conditions: string[] = [];
    const params: string[] = [];

    if (query.status) {
      params.push(query.status);
      conditions.push(`status = $${params.length}`);
    }
    if (query.type) {
      params.push(query.type);
      conditions.push(`type = $${params.length}`);
    }

    const where = conditions.length ? ` where ${conditions.join(" and ")}` : "";
    const { rows } = await this.db.query(
      `select ${COLUMNS} from contributions${where} order by created_at desc`,
      params,
    );

    return rows.map(toEntry);
  }

  async find(id: string): Promise<StoredContribution | null> {
    if (!id.trim()) return null;

    const { rows } = await this.db.query(
      `select ${COLUMNS} from contributions where id = $1`,
      [id],
    );
    return rows.length > 0 ? toEntry(rows[0]) : null;
  }

  async add(entry: StoredContribution): Promise<StoredContribution> {
    await this.db.query(
      `insert into contributions
         (id, type, status, author_name, author_email, target, title, body, created_at, reviewed_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        entry.id,
        entry.type,
        entry.status,
        entry.author,
        entry.email || null,
        entry.target || null,
        entry.title,
        entry.body,
        entry.createdAt || null,
        entry.reviewedAt || null,
      ],
    );

    return entry;
  }

  async setStatus(
    id: string,
    status: ContributionStatus,
    reviewedAt: string,
  ): Promise<StoredContribution | null> {
    if (!id.trim()) return null;

    const { rowCount } = await this.db.query(
      `update contributions set status = $1, reviewed_at = $2 where id = $3`,
      [status, reviewedAt || null, id],
    );

    if (rowCount === 0) return null;
    return this.find(id);
  }

  async listAccepted(): Promise<PublicContribution[]> {
    // Projeção explícita: o e-mail não sai daqui nem por engano.
    const { rows } = await this.db.query(
      `select id, type, author_name, target, title, body, created_at
         from contributions
        where status = $1
        order by created_at desc`,
      ["Aceite"],
    );

    return rows.map((row) => ({
      id: String(row.id),
      type: row.type as ContributionType,
      author: String(row.author_name ?? "Anónimo"),
      target: String(row.target ?? ""),
      title: String(row.title),
      body: String(row.body),
      createdAt: toDateText(row.created_at),
    }));
  }

  async stats(): Promise<ContributionStats> {
    const [total, accepted, pending, perType] = await Promise.all([
      this.db.query(`select count(*) as n from contributions`),
      this.db.query(
        `select count(*) as n from contributions where status = $1`,
        ["Aceite"],
      ),
      this.db.query(
        `select count(*) as n from contributions where status = $1`,
        ["Nova"],
      ),
      Promise.all(
        CONTRIBUTION_TYPES.map(async (type) => {
          const [allType, pendingType] = await Promise.all([
            this.db.query(
              `select count(*) as n from contributions where type = $1`,
              [type],
            ),
            this.db.query(
              `select count(*) as n from contributions
                where status = $1 and type = $2`,
              ["Nova", type],
            ),
          ]);
          return {
            type,
            label: typeLabel(type),
            totalCount: Number(allType.rows[0]?.n ?? 0),
            pendingCount: Number(pendingType.rows[0]?.n ?? 0),
          };
        }),
      ),
    ]);

    return {
      total: Number(total.rows[0]?.n ?? 0),
      accepted: Number(accepted.rows[0]?.n ?? 0),
      pending: Number(pending.rows[0]?.n ?? 0),
      byType: perType.map((entry) => ({
        type: entry.type,
        label: entry.label,
        count: entry.totalCount,
      })),
      pendingByType: perType.map((entry) => ({
        type: entry.type,
        label: entry.label,
        count: entry.pendingCount,
      })),
    };
  }
}
