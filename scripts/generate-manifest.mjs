#!/usr/bin/env node
// Gera MANIFESTO-DE-FICHEIROS.txt a partir do filesystem.
// Não editar o manifesto à mão — corre `npm run manifest` em vez disso.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";

const ROOT = process.cwd();
// Só entram ficheiros do projeto. O que é gerado por ferramentas fica de
// fora, senão o manifesto muda consoante a última vez que se correu um
// teste — e o check:manifest falha por motivos que não são do código.
//
// ··· `.neon` é a configuração local do CLI da Neon (criada por `neon login`
// ou `neon link`) — não é código, não é para versionar.
// ··· `.vercel` é a configuração local do CLI da Vercel (criada por
// `vercel link`) — também não.
// ··· `AGENTS.md` é auto-gerado pelo `next dev` em cada arranque.
const IGNORE = new Set([
  "node_modules",
  ".next",
  ".git",
  ".env.local",
  "dist",
  "test-results",
  ".data",
  "playwright-report",
  "coverage",
  ".neon",
  ".vercel",
  "AGENTS.md",
  ".kilo",
]);
const OUT = "MANIFESTO-DE-FICHEIROS.txt";

async function walk(dir, files = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (IGNORE.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, files);
    else files.push("./" + relative(ROOT, full).split("\\").join("/"));
  }
  return files;
}

/**
 * `--check` não escreve: compara o que o manifesto diz com o que o
 * filesystem diz, e sai com 1 se houver diferença. É o que impede o
 * manifesto de voltar a ficar meses atrás — a 0.17.0 ainda listava
 * `components/ui/`, apagado nessa mesma versão.
 */
const CHECK_ONLY = process.argv.includes("--check");

const files = (await walk(ROOT)).sort();
const header = "# Gerado por scripts/generate-manifest.mjs — não editar.\n\n";
const expected = header + files.join("\n") + "\n";

if (CHECK_ONLY) {
  const actual = await readFile(OUT, "utf8").catch(() => "");
  if (actual === expected) {
    console.log(`check-manifest: ${files.length} entradas, atualizado.`);
    process.exit(0);
  }

  const listed = new Set(actual.split("\n").filter((l) => l.startsWith("./")));
  const missing = files.filter((f) => !listed.has(f));
  const extra = [...listed].filter((f) => !files.includes(f));

  console.error(
    "check-manifest: FALHOU — o manifesto não corresponde aos ficheiros",
  );
  missing.slice(0, 10).forEach((f) => console.error(`  falta:   ${f}`));
  if (missing.length > 10)
    console.error(`  … e mais ${missing.length - 10} em falta`);
  extra.slice(0, 10).forEach((f) => console.error(`  sobra:   ${f}`));
  if (extra.length > 10)
    console.error(`  … e mais ${extra.length - 10} a sobrar`);
  console.error("  Corre `npm run manifest`.");
  process.exit(1);
}

await writeFile(OUT, expected);
console.log(`Manifesto: ${files.length} entradas em ${OUT}`);