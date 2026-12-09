#!/usr/bin/env node
/**
 * Camada Zero — revisão de contribuições.
 *
 * Uso:
 *   npm run revisao                 lista as contribuições pendentes
 *   npm run revisao -- --all        lista todas
 *   npm run revisao -- aceitar <id> marca como Aceite
 *   npm run revisao -- arquivar <id> marca como Arquivada
 *   npm run revisao -- reabrir <id>  volta a Nova
 *
 * Regras:
 * - Nunca apaga contribuições: arquivar é o mais longe que vai.
 * - Não toca no campo `email`; só muda `status` e `reviewedAt`.
 * - Escreve o ficheiro com o mesmo formato e ordenação do resto do projeto.
 */

import fs from "node:fs/promises";
import path from "node:path";

const STORE = path.join(process.cwd(), "content", "contribuicoes.json");
const STATUSES = ["Nova", "Aceite", "Arquivada"];

const TYPE_LABELS = {
  erro: "Erro",
  sugestao: "Sugestão",
  artigo: "Proposta de artigo",
  correcao: "Correção",
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

async function read() {
  const source = await fs.readFile(STORE, "utf8");
  const parsed = JSON.parse(source);
  parsed.contributions = Array.isArray(parsed.contributions)
    ? parsed.contributions
    : [];
  return parsed;
}

async function write(store) {
  await fs.writeFile(STORE, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

function truncate(text, max) {
  const clean = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function list(store, showAll) {
  const entries = showAll
    ? store.contributions
    : store.contributions.filter((entry) => entry.status === "Nova");

  if (entries.length === 0) {
    console.log(
      showAll
        ? "Sem contribuições registadas."
        : "Nada pendente. Todas as contribuições foram revistas.",
    );
    return;
  }

  const sorted = [...entries].sort((a, b) =>
    String(a.createdAt).localeCompare(String(b.createdAt)),
  );

  for (const entry of sorted) {
    const label = TYPE_LABELS[entry.type] ?? entry.type;
    console.log(`\n${entry.id}  ·  ${label}  ·  ${entry.status}`);
    console.log(`  ${truncate(entry.title, 90)}`);
    console.log(
      `  ${entry.author} · ${entry.createdAt}${entry.target ? ` · ${entry.target}` : ""}`,
    );
    console.log(`  ${truncate(entry.body, 240)}`);
  }

  const pending = store.contributions.filter(
    (entry) => entry.status === "Nova",
  ).length;
  console.log(`\n${sorted.length} listada(s) · ${pending} pendente(s).`);
}

async function change(id, status) {
  if (!id) {
    console.error("Falta o id. Ex.: npm run revisao -- aceitar m5x2a1-9f3k2p");
    process.exitCode = 1;
    return;
  }

  const store = await read();
  const entry = store.contributions.find((item) => item.id === id);

  if (!entry) {
    console.error(`Sem contribuição com o id ${id}.`);
    process.exitCode = 1;
    return;
  }

  const before = entry.status;
  entry.status = status;
  entry.reviewedAt = status === "Nova" ? "" : today();

  await write(store);
  console.log(`${id}: ${before} → ${status}`);
}

async function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const command = args[0] ?? "listar";

  if (command === "listar" || command === "list") {
    const store = await read();
    list(store, args.includes("--all"));
    return;
  }

  if (command === "aceitar" || command === "accept") {
    await change(args[1], STATUSES[1]);
    return;
  }

  if (command === "arquivar" || command === "archive") {
    await change(args[1], STATUSES[2]);
    return;
  }

  if (command === "reabrir" || command === "reopen") {
    await change(args[1], STATUSES[0]);
    return;
  }

  console.error(`Comando desconhecido: ${command}`);
  console.error(
    "Uso: npm run revisao [-- --all | aceitar <id> | arquivar <id>]",
  );
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
