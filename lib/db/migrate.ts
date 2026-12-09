/**
 * BitRaiz
 *
 * Responsabilidade:
 * Correr as migrações pendentes, uma vez cada, e registar o que correu.
 *
 * O registo (`schema_migrations`) é o que torna a operação segura de repetir:
 * correr `npm run db:migrate` duas vezes não faz nada na segunda, e é por
 * isso que pode entrar no arranque sem medo.
 *
 * Dependências:
 * - lib/db/dialect (tipo)
 * - lib/db/migrations (lista)
 *
 * Utilizado por:
 * - scripts/db-migrate.mjs
 * - lib/db/migrations.test.ts
 */

import type { Dialect } from "@/lib/db/dialect";
import {
  MIGRATIONS,
  MIGRATIONS_TABLE,
  type Migration,
} from "@/lib/db/migrations";

export type MigrateResult = {
  applied: string[];
  skipped: string[];
};

/** Versões já aplicadas, por nome. */
export async function appliedMigrations(db: Dialect): Promise<string[]> {
  await db.query(`
    create table if not exists ${MIGRATIONS_TABLE} (
      name        text primary key,
      applied_at  timestamptz not null default now()
    )
  `);

  const { rows } = await db.query(
    `select name from ${MIGRATIONS_TABLE} order by name`,
  );
  return rows.map((row) => String(row.name));
}

/**
 * Aplica as migrações pendentes por ordem. Cada uma numa transação própria:
 * se a terceira falhar, a primeira e a segunda ficam aplicadas e a terceira
 * não deixa nada a meio.
 */
export async function migrate(
  db: Dialect,
  migrations: Migration[] = MIGRATIONS,
): Promise<MigrateResult> {
  const applied = new Set(await appliedMigrations(db));
  const result: MigrateResult = { applied: [], skipped: [] };

  for (const migration of migrations) {
    if (applied.has(migration.name)) {
      result.skipped.push(migration.name);
      continue;
    }

    await db.transaction(async (tx) => {
      await migration.up(tx);
      await tx.query(`insert into ${MIGRATIONS_TABLE} (name) values ($1)`, [
        migration.name,
      ]);
    });

    result.applied.push(migration.name);
  }

  return result;
}

/**
 * O esquema declarado nas migrações tem de ser o esquema que a base de dados
 * tem. Devolve as migrações que faltam aplicar — vazio significa em dia.
 */
export async function pendingMigrations(
  db: Dialect,
  migrations: Migration[] = MIGRATIONS,
): Promise<string[]> {
  const applied = new Set(await appliedMigrations(db));
  return migrations
    .map((migration) => migration.name)
    .filter((name) => !applied.has(name));
}
