import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir)) {
    const f = join(dir, e);
    if (statSync(f).isDirectory()) out.push(...walk(f));
    else if (extname(e) === '.md') out.push(f);
  }
  return out;
}

const files = walk(join(process.cwd(), 'content'));
let changed = 0;

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const fmMatch = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  if (!fmMatch) continue; // sem frontmatter → não mexer

  const fm = fmMatch[0];
  let body = text.slice(fm.length);

  // Remove o H1 apenas se for a primeira linha não-vazia do corpo
  // (padrão de "título duplicado"). H1 a meio do corpo não é tocado
  // — deve ser resolvido manualmente, se existir.
  const lines = body.split(/\r?\n/);
  let firstNonBlank = 0;
  while (firstNonBlank < lines.length && lines[firstNonBlank].trim() === '') {
    firstNonBlank++;
  }

  if (firstNonBlank < lines.length && /^#\s+\S/.test(lines[firstNonBlank])) {
    const removed = lines.splice(firstNonBlank, 1)[0];
    // Remove uma linha em branco consecutiva, para não deixar 2 seguidas
    if (lines[firstNonBlank] === '') lines.splice(firstNonBlank, 1);

    writeFileSync(file, fm + lines.join('\n'), 'utf8');
    console.log(`✓ ${relative(process.cwd(), file)}`);
    console.log(`  removido: ${removed.trim()}`);
    changed++;
  }
}

console.log(`\n${changed} ficheiro(s) corrigido(s).`);