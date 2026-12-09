#!/usr/bin/env node
/**
 * Camada Zero — verificador de dívida técnica.
 *
 * Procura sinais que envelhecem mal: promessas sem data, funcionalidades
 * anunciadas que não existem, números escritos à mão que deviam ser
 * calculados, e blocos TODO esquecidos.
 *
 * Uso:
 *   npm run check:futuro
 *
 * Sai com código 1 se encontrar algo. Corre dentro de `npm run check:fast`
 * apenas os avisos informativos; os erros bloqueiam o build.
 */

import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();

/** Pastas onde procurar. Ficam de fora build, dependências e backups. */
const SCAN = ["app", "components", "content", "lib"];

const IGNORED_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  "backups",
  ".abacusai-bot",
]);

/** Ficheiros que falam do futuro de propósito. */
const EXEMPT = new Set([
  "docs/ROADMAP.md",
  "docs/tecnico/DECISOES-ARQUITETURA.md",
  "docs/COMUNIDADE.md",
  "CHANGELOG.md",
]);

const RULES = [
  {
    id: "promessa-sem-data",
    severity: "erro",
    // «chegarão», «em breve», «v0.7.0» em texto visível: promessas.
    pattern:
      /\b(chegar(á|ão)|em breve|brevemente|numa próxima versão|na v0\.\d+\.\d+)\b/gi,
    hint: "Promessa sem data em texto público. Diz o que existe hoje ou dá uma condição, não uma promessa.",
  },
  {
    id: "placeholder-morto",
    severity: "erro",
    pattern: /em preparação|a ser preparad|será disponibilizad/gi,
    hint: "Placeholder de conteúdo inexistente. Se o conteúdo existe, o fallback é código morto.",
  },
  {
    id: "contagem-manual",
    severity: "aviso",
    // «11 laboratórios» escrito à mão num .tsx/.ts: quebra em silêncio.
    pattern:
      /\b\d{1,3}\s+(artigos|laboratórios|recursos|projetos|ferramentas)\b/gi,
    hint: "Contagem escrita à mão. Calcula a partir do loader — senão fica errada no primeiro conteúdo novo.",
  },
  {
    id: "todo-esquecido",
    severity: "aviso",
    pattern: /\b(TODO|FIXME|HACK|XXX)\b/g,
    hint: "Marcador de trabalho pendente. Ou se resolve ou se abre um ADR.",
  },
];

async function walk(dir, files = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return files;
  }

  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await walk(full, files);
    } else if (/\.(tsx?|md|mdx)$/.test(entry.name)) {
      files.push(full);
    }
  }

  return files;
}

function lineOf(source, index) {
  return source.slice(0, index).split("\n").length;
}

async function main() {
  const findings = [];
  let scanned = 0;

  for (const folder of SCAN) {
    const files = await walk(path.join(ROOT, folder));

    for (const file of files) {
      const relativePath = path.relative(ROOT, file).split(path.sep).join("/");
      if (EXEMPT.has(relativePath)) continue;

      let source;
      try {
        source = await fs.readFile(file, "utf8");
      } catch {
        continue;
      }

      scanned += 1;

      for (const rule of RULES) {
        rule.pattern.lastIndex = 0;
        let match;
        while ((match = rule.pattern.exec(source)) !== null) {
          findings.push({
            rule: rule.id,
            severity: rule.severity,
            hint: rule.hint,
            file: relativePath,
            line: lineOf(source, match.index),
            text: match[0],
          });
          if (match.index === rule.pattern.lastIndex)
            rule.pattern.lastIndex += 1;
        }
      }
    }
  }

  if (findings.length === 0) {
    console.log(`check:futuro: ${scanned} ficheiro(s) analisado(s), 0 sinais.`);
    return;
  }

  const errors = findings.filter((item) => item.severity === "erro");
  const warnings = findings.filter((item) => item.severity === "aviso");

  for (const item of [...errors, ...warnings]) {
    const tag = item.severity === "erro" ? "ERRO " : "aviso";
    console.log(
      `${tag} ${item.file}:${item.line} · ${item.rule} · «${item.text}»`,
    );
    console.log(`      ${item.hint}`);
  }

  console.log(
    `\ncheck:futuro: ${scanned} ficheiro(s), ${errors.length} erro(s), ${warnings.length} aviso(s).`,
  );

  if (errors.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
