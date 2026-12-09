#!/usr/bin/env node
// Gera MANIFESTO-DE-FICHEIROS.txt a partir do filesystem.
// Não editar o manifesto à mão — corre `npm run manifest` em vez disso.
import { readdir, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const IGNORE = new Set(["node_modules", ".next", ".git", ".env.local", "dist"]);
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

const files = (await walk(ROOT)).sort();
const header = "# Gerado por scripts/generate-manifest.mjs — não editar.\n\n";
await writeFile(OUT, header + files.join("\n") + "\n");
console.log(`Manifesto: ${files.length} entradas em ${OUT}`);
