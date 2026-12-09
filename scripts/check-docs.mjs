#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = process.cwd();
const errors = [];

const pkg = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
const version = pkg.version;
console.log(`check-docs: package.json version = ${version}`);

const roadmap = await readFile(join(ROOT, "docs/ROADMAP.md"), "utf8");
const m1 = roadmap.match(/Versão atual: \*\*(\d+\.\d+\.\d+)\*\*/);
if (!m1) errors.push('ROADMAP.md: falta "Versão atual: **X.Y.Z**"');
else if (m1[1] !== version)
  errors.push(`ROADMAP.md tem ${m1[1]}, package.json tem ${version}`);

const estado = await readFile(join(ROOT, "docs/ESTADO-ATUAL.md"), "utf8");
const m2 = estado.match(
  /\*\*Versão(?: do projeto| estrutural)?:\*\*\s*(\d+\.\d+\.\d+)/,
);
if (m2) errors.push(`ESTADO-ATUAL.md: declara versão fixa "${m2[1]}"`);

if (estado.charCodeAt(0) === 0xfeff) errors.push("ESTADO-ATUAL.md: tem BOM");
if (estado.includes("Ã£") || estado.includes("Ã§"))
  errors.push("ESTADO-ATUAL.md: mojibake");

if (errors.length) {
  console.error("check-docs: FALHOU");
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}
console.log("check-docs: OK");
