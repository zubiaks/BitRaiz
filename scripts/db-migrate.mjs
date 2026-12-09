#!/usr/bin/env node
/**
 * BitRaiz — migrações da base de dados.
 *
 *   node scripts/db-migrate.mjs            aplica as migrações pendentes
 *   node scripts/db-migrate.mjs --status   só diz o que falta
 *
 * Lê `COMMUNITY_DATABASE_URL` (e, na falta dela, `DATABASE_URL`). Sem
 * nenhuma das duas não faz nada e diz porquê: um script de migração que
 * adivinha a base de dados é um script que um dia migra a errada.
 */

import { register, registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

// O projeto usa TypeScript com o alias `@/`; para correr fora do Next é
// preciso ensinar ao Node a resolvê-los.
// O Node avisa ao carregar TypeScript fora do Next, uma vez por ficheiro.
// Silenciado antes do primeiro import — um aviso por ficheiro esconde o que
// interessa. `register` é o caminho que aceita um `resolve` assíncrono.
// `register()` está deprecado; `registerHooks()` é o substituto e resolve no
// processo. O hook devolve sempre um resultado, por isso os dois caminhos
// aceitam a mesma função.
if (typeof registerHooks === "function") {
  const { resolve } = await import("./ts-alias-loader.mjs");
  registerHooks({ resolve });
} else {
  register(
    pathToFileURL("./scripts/ts-alias-loader.mjs").href,
    import.meta.url,
  );
}

const connectionString =
  process.env.COMMUNITY_DATABASE_URL || process.env.DATABASE_URL;

if (!connectionString) {
  console.error(
    "COMMUNITY_DATABASE_URL não está definida. Copia .env.example para .env.local\n" +
      "e cola lá a ligação do Neon ou do Supabase. Sem ela, as contribuições ficam\n" +
      "no ficheiro content/contribuicoes.json.",
  );
  process.exit(1);
}

process.env.COMMUNITY_DATABASE_URL = connectionString;

const { getPostgresDialect } = await import("../lib/db/postgres.ts");
const { migrate, pendingMigrations, appliedMigrations } =
  await import("../lib/db/migrate.ts");

const db = await getPostgresDialect();

try {
  if (process.argv.includes("--status")) {
    const applied = await appliedMigrations(db);
    const pending = await pendingMigrations(db);

    console.log(`Base de dados: ${describe()}`);
    console.log(
      `Aplicadas: ${applied.length === 0 ? "nenhuma" : applied.join(", ")}`,
    );
    console.log(
      `Pendentes: ${pending.length === 0 ? "nenhuma" : pending.join(", ")}`,
    );
  } else {
    const result = await migrate(db);

    console.log(`Base de dados: ${describe()}`);
    if (result.applied.length === 0) {
      console.log("Nada a fazer — o esquema já está em dia.");
    } else {
      for (const name of result.applied) console.log(`aplicada: ${name}`);
    }
    if (result.skipped.length > 0) {
      console.log(`já aplicadas: ${result.skipped.length}`);
    }
  }
} catch (error) {
  // Sem servidor, o `pg` devolve um AggregateError sem mensagem útil.
  const code = error?.code ?? error?.errors?.[0]?.code;
  if (code === "ECONNREFUSED") {
    console.error(
      `Não há servidor em ${describe()}. A ligação está certa mas ninguém responde —\n` +
        "verifica se o Neon/Supabase está acordado e se o host está correto.",
    );
  } else {
    console.error(`Falhou: ${error?.message ?? error}`);
  }
  process.exitCode = 1;
} finally {
  await db.close();
}

/** Host e base de dados, nunca o utilizador nem a password. */
function describe() {
  try {
    const url = new URL(connectionString);
    return `${url.host}${url.pathname}`;
  } catch {
    return "(ligação não reconhecida)";
  }
}
