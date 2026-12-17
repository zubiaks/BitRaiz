import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();

const START_MARKER = "<!-- REPO-SUMMARY:START -->";
const END_MARKER = "<!-- REPO-SUMMARY:END -->";

const IGNORED_DIRS = new Set([
  ".git",
  ".next",
  ".husky",
  "node_modules",
  "coverage",
  "playwright-report",
  "test-results",
]);

function getArgValue(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return fallback;
}

function walkFiles(dirPath, visitor) {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, visitor);
    } else if (entry.isFile()) {
      visitor(full, entry.name);
    }
  }
}

function countByPredicate(dirPath, predicate) {
  let count = 0;
  walkFiles(dirPath, (full, name) => {
    if (predicate(full, name)) count += 1;
  });
  return count;
}

function resolveExistingDir(candidates) {
  for (const rel of candidates) {
    const abs = path.join(root, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
      return rel;
    }
  }
  return candidates[0];
}

function gitSafe(args) {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  } catch {
    return "n/d";
  }
}

function buildSummary() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

  const seccoes = {
    wiki: resolveExistingDir(["content/wiki", "wiki", "src/content/wiki"]),
    laboratorios: resolveExistingDir([
      "content/laboratorios",
      "laboratorios",
      "src/content/laboratorios",
    ]),
    recursos: resolveExistingDir(["content/recursos", "recursos", "src/content/recursos"]),
    projetos: resolveExistingDir(["content/projetos", "projetos", "src/content/projetos"]),
  };

  const isMarkdownContent = (_, name) =>
    (name.endsWith(".md") || name.endsWith(".mdx")) && !name.startsWith("_");

  const isTestFile = (_, name) =>
    /\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs)$/.test(name);

  const contagensConteudo = {
    wiki: countByPredicate(path.join(root, seccoes.wiki), isMarkdownContent),
    laboratorios: countByPredicate(path.join(root, seccoes.laboratorios), isMarkdownContent),
    recursos: countByPredicate(path.join(root, seccoes.recursos), isMarkdownContent),
    projetos: countByPredicate(path.join(root, seccoes.projetos), isMarkdownContent),
  };

  const testesEmTestsDir = countByPredicate(path.join(root, "tests"), isTestFile);
  const totalTestesRepo = countByPredicate(root, isTestFile);

  return {
    versao: pkg.version,
    branch: gitSafe(["rev-parse", "--abbrev-ref", "HEAD"]),
    commit: gitSafe(["rev-parse", "--short", "HEAD"]),
    pastasDetetadas: seccoes,
    conteudo: contagensConteudo,
    totalConteudo: Object.values(contagensConteudo).reduce((acc, n) => acc + n, 0),
    testes: {
      emTests: testesEmTestsDir,
      emCodigoEModulos: Math.max(0, totalTestesRepo - testesEmTestsDir),
      total: totalTestesRepo,
    },
  };
}

function renderBlock(summary) {
  return [
    START_MARKER,
    `- **Versão:** \`${summary.versao}\``,
    `- **Branch / Commit:** \`${summary.branch}\` (\`${summary.commit}\`)`,
    `- **Wiki (\`${summary.pastasDetetadas.wiki}\`):** ${summary.conteudo.wiki}`,
    `- **Laboratórios (\`${summary.pastasDetetadas.laboratorios}\`):** ${summary.conteudo.laboratorios}`,
    `- **Recursos (\`${summary.pastasDetetadas.recursos}\`):** ${summary.conteudo.recursos}`,
    `- **Projetos (\`${summary.pastasDetetadas.projetos}\`):** ${summary.conteudo.projetos}`,
    `- **Total de conteúdos:** ${summary.totalConteudo}`,
    `- **Testes (\`tests/\`):** ${summary.testes.emTests} | **Módulos:** ${summary.testes.emCodigoEModulos} | **Total:** ${summary.testes.total}`,
    END_MARKER,
  ].join("\n");
}

function updateMarkdownFile(relTarget, block, checkOnly) {
  const absTarget = path.resolve(root, relTarget);
  if (!fs.existsSync(absTarget)) {
    throw new Error(`Ficheiro de destino não encontrado: ${relTarget}`);
  }

  const original = fs.readFileSync(absTarget, "utf8");
  const startIdx = original.indexOf(START_MARKER);
  const endIdx = original.indexOf(END_MARKER);

  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(
      `Marcadores em falta ou mal ordenados em ${relTarget} (${START_MARKER} ... ${END_MARKER})`
    );
  }

  const before = original.slice(0, startIdx);
  const after = original.slice(endIdx + END_MARKER.length);
  const updated = `${before}${block}${after}`;

  if (checkOnly) {
    if (updated !== original) {
      console.error(`Resumo desatualizado em ${relTarget}`);
      process.exitCode = 1;
    } else {
      console.log(`Resumo atualizado em ${relTarget}`);
    }
    return;
  }

  if (updated !== original) {
    fs.writeFileSync(absTarget, updated, "utf8");
    console.log(`Atualizado bloco em ${relTarget}`);
  } else {
    console.log(`Sem alterações no bloco em ${relTarget}`);
  }
}

const summary = buildSummary();

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  const target = getArgValue("--target", "docs/ESTADO-ATUAL.md");
  const checkOnly = process.argv.includes("--check");
  const block = renderBlock(summary);
  updateMarkdownFile(target, block, checkOnly);
}
