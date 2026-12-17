#!/usr/bin/env node
/**
 * BitRaiz — gestão de espaços (Anel 3) pela linha de comandos.
 *
 * Porque um script e não uma página de administração: criar um espaço e gerar
 * um convite são operações raras, feitas por uma pessoa, com pressa. Uma
 * página de administração seria uma superfície de ataque permanente para uma
 * tarefa que acontece duas vezes por semestre.
 *
 * Uso:
 *   npm run espaco criar -- --slug cet-redes --nome "CET Redes 2026/27"
 *   npm run espaco convidar -- --espaco cet-redes --usos 30 --dias 30
 *   npm run espaco listar
 *
 * Nunca imprime a base de dados nem o URL: só o que é preciso.
 */

import { randomBytes, randomUUID } from "node:crypto";
import { register, registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

if (typeof registerHooks === "function") {
  const { resolve } = await import("./ts-alias-loader.mjs");
  registerHooks({ resolve });
} else {
  register(
    pathToFileURL("./scripts/ts-alias-loader.mjs").href,
    import.meta.url,
  );
}

const { getPostgresDialect } = await import("../lib/db/postgres.ts");

const args = process.argv.slice(2);
const command = args[0];

function flag(name, fallback = null) {
  const index = args.indexOf(`--${name}`);
  if (index === -1 || index + 1 >= args.length) return fallback;
  const candidate = args[index + 1];
  return candidate.startsWith("--") ? fallback : candidate;
}

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function parsePositiveInt(raw, label) {
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return null;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    fail(`${label} tem de ser um número inteiro ≥ 1.`);
  }
  return value;
}

if (!process.env.COMMUNITY_DATABASE_URL && !process.env.DATABASE_URL) {
  fail(
    "Falta COMMUNITY_DATABASE_URL. Este script nunca adivinha a base de dados.",
  );
}

const db = await getPostgresDialect();

try {
  if (command === "criar") {
    const slug = flag("slug")?.trim().toLowerCase() ?? "";
    const name = flag("nome")?.trim() ?? "";
    const description = flag("descricao", "")?.trim() ?? "";

    if (!slug || !name) fail("Uso: criar --slug <endereco> --nome <nome>");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      fail("O slug só pode ter minúsculas, números e hífenes.");
    }

    const existing = await db.query(`select id from spaces where slug = $1`, [
      slug,
    ]);
    if (existing.rows.length > 0) {
      fail(`Já existe um espaço com o slug "${slug}".`);
    }

    await db.query(
      `insert into spaces (id, slug, name, description) values ($1, $2, $3, $4)`,
      [randomUUID(), slug, name, description],
    );

    console.log(`✓ Espaço "${name}" criado em /espacos/${slug}`);
    console.log(
      "  Falta dar-te como gestor: corre `npm run espaco convidar -- --espaco " +
        slug +
        " --papel gestor`.",
    );
  } else if (command === "convidar") {
    const slug = flag("espaco")?.trim().toLowerCase() ?? "";
    if (!slug) {
      fail(
        "Uso: convidar --espaco <slug> [--usos 1] [--dias 30] [--papel membro]",
      );
    }

    const { rows } = await db.query(
      `select id, name from spaces where slug = $1`,
      [slug],
    );
    if (rows.length === 0) {
      fail(`Não existe nenhum espaço com o slug "${slug}".`);
    }

    const spaceId = String(rows[0].id);
    const maxUses = parsePositiveInt(flag("usos", "1"), "--usos") ?? 1;
    const days = parsePositiveInt(flag("dias", null), "--dias");
    const role = (flag("papel", "membro") ?? "membro").trim().toLowerCase();

    if (!["membro", "gestor"].includes(role)) {
      fail("--papel é 'membro' ou 'gestor'.");
    }

    // 16 bytes em base64url: 22 caracteres. Um convite que se adivinha é uma
    // porta aberta; 128 bits não se adivinham.
    const code = randomBytes(16).toString("base64url");
    const expiresAt =
      days !== null ? new Date(Date.now() + days * 24 * 60 * 60 * 1000) : null;

    await db.query(
      `insert into space_invites (code, space_id, role, max_uses, expires_at)
       values ($1, $2, $3, $4, $5)`,
      [code, spaceId, role, maxUses, expiresAt],
    );

    console.log(
      `✓ Convite para "${rows[0].name}" (${role}, ${maxUses} uso(s))`,
    );
    console.log("");
    console.log(`  /espacos/entrar?codigo=${code}`);
    console.log("");
    console.log(
      expiresAt
        ? `  Válido até ${expiresAt.toLocaleDateString("pt-PT")}.`
        : "  Sem prazo. Gera outro quando este acabar.",
    );
  } else if (command === "listar") {
    const { rows } = await db.query(
      `select s.slug, s.name,
              (select count(*) from space_members m where m.space_id = s.id) as membros,
              (select count(*) from space_materials t where t.space_id = s.id) as materiais,
              (select count(*) from space_invites i where i.space_id = s.id) as convites
         from spaces s
        order by s.name`,
    );

    if (rows.length === 0) {
      console.log(
        "Ainda não há espaços. Cria o primeiro com `npm run espaco criar`.",
      );
    } else {
      for (const row of rows) {
        console.log(
          `  ${String(row.slug).padEnd(24)} ${row.name} — ${row.membros} membro(s), ${row.materiais} material(is), ${row.convites} convite(s)`,
        );
      }
    }
  } else {
    console.log("Uso: npm run espaco <criar|convidar|listar> [opções]");
    process.exit(command ? 1 : 0);
  }
} finally {
  await db.close();
}
