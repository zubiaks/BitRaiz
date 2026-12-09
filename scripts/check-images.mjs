#!/usr/bin/env node
// Verifica que cada ![](/assets/...) em content/ resolve a um ficheiro real.
// Ver docs/GUIA-IMAGENS-E-DIAGRAMAS.md §8.
import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const CONTENT = join(ROOT, "content");
const PUBLIC = join(ROOT, "public");
const errors = [];

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.name.endsWith(".md")) yield full;
  }
}

const IMG_RE = /!\[[^\]]*\]\((\/assets\/[^) \t]+)/g;

for await (const file of walk(CONTENT)) {
  const content = await readFile(file, "utf8");
  for (const match of content.matchAll(IMG_RE)) {
    const rel = match[1].replace(/^\//, "");
    const target = join(PUBLIC, rel);
    try {
      await stat(target);
    } catch {
      errors.push(`${relative(ROOT, file)} → ${match[1]} (não existe)`);
    }
  }
}

if (errors.length) {
  console.error("check-images: FALHOU");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("check-images: OK");
