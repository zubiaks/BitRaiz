#!/usr/bin/env node
// Verifica que package.json e ROADMAP.md declaram a mesma versão.
// Ver docs/DECISOES-TECNICAS.md §7.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = process.cwd();
const errors = [];

const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
const version = pkg.version;
console.log(`check-docs: package.json version = ${version}`);

const roadmap = await readFile(join(ROOT, 'docs/ROADMAP.md'), 'utf8');
const roadmapMatch = roadmap.match(/Versão atual: \*\*(\d+\.\d+\.\d+)\*\*/);
if (!roadmapMatch) {
  errors.push('ROADMAP.md: falta "Versão atual: **X.Y.Z**"');
} else if (roadmapMatch[1] !== version) {
  errors.push(`ROADMAP.md tem ${roadmapMatch[1]}, package.json tem ${version}`);
}

// PROJETO, ESTADO-ATUAL, INVENTARIO não podem declarar versão fixa.
// Apanha: **Versão:** X.Y.Z | **Versão do projeto:** X.Y.Z | **Versão estrutural:** X.Y.Z
for (const doc of [
  'docs/PROJETO-CAMADA-ZERO.md',
  'docs/ESTADO-ATUAL.md',
  'docs/INVENTARIO.md',
]) {
  const content = await readFile(join(ROOT, doc), 'utf8');
  const m = content.match(/\*\*Versão(?: do projeto| estrutural)?:\*\*\s*(\d+\.\d+\.\d+)/);
  if (m) {
    errors.push(
      `${doc}: declara versão fixa "${m[1]}" — deve referenciar package.json`,
    );
  }
}

// Manifesto deve coincidir com filesystem (contagem só).
// Não regenera — só avisa se o ficheiro tem mais/menos de N entradas.
const manifest = await readFile(join(ROOT, 'MANIFESTO-DE-FICHEIROS.txt'), 'utf8');
const manifestEntries = manifest
  .split('\n')
  .filter((l) => l.startsWith('./')).length;
if (manifestEntries < 100) {
  errors.push(
    `MANIFESTO-DE-FICHEIROS.txt: apenas ${manifestEntries} entradas (esperado >100). Corre "npm run manifest".`,
  );
}

// Sem BOM em nenhum ficheiro .md importante
for (const doc of [
  'docs/ESTADO-ATUAL.md',
  'docs/INVENTARIO.md',
  'docs/ROADMAP.md',
]) {
  const content = await readFile(join(ROOT, doc), 'utf8');
  if (content.charCodeAt(0) === 0xfeff) {
    errors.push(`${doc}: tem BOM — deve ser UTF-8 sem BOM`);
  }
  // Mojibake clássico
  if (content.includes('Ã£') || content.includes('Ã§')) {
    errors.push(`${doc}: contém mojibake (Ã£, Ã§) — ficheiro não é UTF-8 válido`);
  }
}

if (errors.length) {
  console.error('check-docs: FALHOU');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('check-docs: OK');