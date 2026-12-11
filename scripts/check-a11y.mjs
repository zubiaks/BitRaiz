#!/usr/bin/env node
/**
 * Auditoria de acessibilidade estática sobre o build de produção.
 *
 * Duas camadas:
 *
 *  1. **Estrutura** — lê o HTML de `.next/server/app/**\/*.html` e verifica o que
 *     se pode provar sem browser: `lang`, um `<main>`, um `<h1>`, ligação de
 *     salto válida, títulos sem saltos de nível, `<img>` com `alt`, campos com
 *     rótulo, `role="dialog"` com `aria-modal`.
 *
 *  2. **axe-core** — quando o `jsdom` está instalado (`npm i -D jsdom`), corre
 *     as regras WCAG 2.2 A/AA sobre o mesmo HTML.
 *
 * Não substitui os testes manuais (teclado, leitor de ecrã): substitui a parte
 * mecânica, para que o teste manual procure o que só um humano vê.
 *
 * Uso:
 *   npm run build && npm run check:a11y
 *   npm run check:a11y -- --json
 *   npm run check:a11y -- --only /wiki
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const APP_DIR = ".next/server/app";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const onlyIndex = args.indexOf("--only");
const only = onlyIndex === -1 ? null : args[onlyIndex + 1];

function fail(message) {
  console.error(`check-a11y: ${message}`);
  process.exit(1);
}

// ─────────────────────────────────────────────────── descoberta de páginas

function routeFromFile(file) {
  const rel = relative(APP_DIR, file).split(sep).join("/");
  const route = "/" + rel.replace(/\.html$/, "");
  return route === "/index" ? "/" : route;
}

function collectHtml(dir, found = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry.startsWith(".") || entry === "chunks") continue;
      collectHtml(full, found);
    } else if (entry.endsWith(".html")) {
      found.push(full);
    }
  }
  return found;
}

let pages;
try {
  pages = collectHtml(APP_DIR)
    .map((file) => ({ file, route: routeFromFile(file) }))
    .sort((a, b) => a.route.localeCompare(b.route, "pt"));
} catch {
  fail(`não encontrei ${APP_DIR}. Corre \`npm run build\` primeiro.`);
}
if (pages.length === 0)
  fail("o build não tem páginas HTML. Corre `npm run build` primeiro.");
if (only)
  pages = pages.filter(
    (p) => p.route === only || p.route.startsWith(`${only}/`),
  );
if (pages.length === 0) fail(`nenhuma página corresponde a --only ${only}.`);

// ──────────────────────────────────────────────── verificações estruturais

const SKIP_PATTERNS = [/saltar para/i, /skip to/i];

/** Todos os atributos de todas as etiquetas de abertura (regex, sem DOM). */
function tags(html) {
  return [
    ...html.matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g),
  ].map((m) => ({
    name: m[1].toLowerCase(),
    attrs: m[2],
    raw: m[0],
  }));
}

function attr(attrs, name) {
  const match = attrs.match(
    new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"),
  );
  if (!match) return null;
  return match[2] ?? match[3] ?? "";
}

function structuralChecks(html) {
  const issues = [];
  const all = tags(html);

  // `/_global-error.html` é o fallback **embutido no Next**, usado só se o
  // `app/global-error.tsx` rebentar. Não é nosso: as regras de estrutura não
  // se lhe aplicam (e ele nem tem `lang` nem `<main>`).
  if (/<html[^>]*id="__next_error__"/.test(html)) return [];

  const htmlTag = all.find((t) => t.name === "html");
  const lang = htmlTag ? attr(htmlTag.attrs, "lang") : null;
  if (!lang) issues.push("`<html>` sem atributo `lang`.");
  else if (!/^pt(-PT)?$/i.test(lang))
    issues.push(`\`<html lang="${lang}">\` não é pt-PT.`);

  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!title || !title[1].trim()) issues.push("Página sem `<title>`.");

  const mains = all.filter((t) => t.name === "main").length;
  if (mains === 0) issues.push("Sem elemento `<main>`.");
  if (mains > 1) issues.push(`${mains} elementos \`<main>\` (deve haver um).`);

  if (all.filter((t) => t.name === "h1").length === 0)
    issues.push("Página sem `<h1>`.");

  // Ligação de salto: tem de existir e apontar para um id presente.
  const anchors = all.filter((t) => t.name === "a");
  const ids = new Set(all.map((t) => attr(t.attrs, "id")).filter(Boolean));
  const skip = anchors.find((a) => {
    const href = attr(a.attrs, "href") ?? "";
    if (!href.startsWith("#")) return false;
    const start = html.indexOf(a.raw);
    const text = html.slice(start + a.raw.length, html.indexOf("</a>", start));
    return SKIP_PATTERNS.some((pattern) => pattern.test(text));
  });
  if (!skip) {
    issues.push('Sem ligação "Saltar para o conteúdo principal".');
  } else {
    const target = (attr(skip.attrs, "href") ?? "").slice(1);
    if (target && !ids.has(target)) {
      issues.push(`A ligação de salto aponta para #${target}, que não existe.`);
    }
  }

  // Ordem de títulos: um salto de mais de um nível é erro.
  const headings = [
    ...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi),
  ].map((m) => ({
    level: Number(m[1]),
    text: m[2]
      .replace(/<[^>]*>/g, "")
      .trim()
      .slice(0, 50),
  }));
  for (let i = 1; i < headings.length; i += 1) {
    if (headings[i].level - headings[i - 1].level > 1) {
      issues.push(
        `Título salta de h${headings[i - 1].level} para h${headings[i].level} ("${headings[i].text}").`,
      );
      break;
    }
  }

  for (const dialog of all.filter((t) => attr(t.attrs, "role") === "dialog")) {
    if (!attr(dialog.attrs, "aria-modal"))
      issues.push('`role="dialog"` sem `aria-modal`.');
    if (
      !attr(dialog.attrs, "aria-label") &&
      !attr(dialog.attrs, "aria-labelledby")
    ) {
      issues.push('`role="dialog"` sem `aria-label`/`aria-labelledby`.');
    }
  }

  for (const img of all.filter((t) => t.name === "img")) {
    if (!/\balt\s*=/i.test(img.attrs)) {
      issues.push(
        `\`<img>\` sem \`alt\`: ${attr(img.attrs, "src") ?? "(sem src)"}`,
      );
    }
  }

  // Campos com rótulo: `<label>` que envolve, `for`/`id`, ou aria-label.
  //
  // O "envolver" tem de ser verificado na posição do campo, não com regex por
  // etiqueta: um `<label>` pode fechar antes do `<input>` seguinte. Aqui
  // percorre-se o HTML e conta-se a profundidade de `<label>` em cada momento.
  const labelFors = new Set(
    all
      .filter((t) => t.name === "label")
      .map((t) => attr(t.attrs, "for"))
      .filter(Boolean),
  );
  const labelSpans = [];
  const labelRe = /<(\/?)label\b[^>]*>/gi;
  let match;
  while ((match = labelRe.exec(html)) !== null) {
    labelSpans.push({
      start: match.index,
      end: match.index + match[0].length,
      closing: match[1] === "/",
    });
  }
  const insideLabel = (position) => {
    let depth = 0;
    for (const span of labelSpans) {
      if (span.start >= position) break;
      depth += span.closing ? -1 : 1;
    }
    return depth > 0;
  };

  const unlabeled = [];
  const fieldRe = /<(input|select|textarea)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi;
  while ((match = fieldRe.exec(html)) !== null) {
    const attrs = match[2];
    const type = (attr(attrs, "type") ?? "text").toLowerCase();
    if (["hidden", "submit", "button", "reset"].includes(type)) continue;
    const id = attr(attrs, "id");
    const labelled =
      insideLabel(match.index) ||
      (id && labelFors.has(id)) ||
      attr(attrs, "aria-label") ||
      attr(attrs, "aria-labelledby");
    if (!labelled)
      unlabeled.push(
        attr(attrs, "name") ?? attr(attrs, "placeholder") ?? match[1],
      );
  }
  if (unlabeled.length > 0) {
    issues.push(
      `${unlabeled.length} campo(s) sem rótulo (nem \`<label>\` a envolver, nem \`for\`/\`id\`, nem \`aria-label\`): ${unlabeled.join(", ")}`,
    );
  }

  return issues;
}

// ─────────────────────────────────────── axe-core (opcional, com jsdom)

let JSDOM = null;
try {
  ({ JSDOM } = await import("jsdom"));
} catch {
  // sem jsdom: só a camada estrutural
}

let axeSource = null;
if (JSDOM) {
  try {
    axeSource = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
  } catch {
    axeSource = null;
  }
}

/** Remove os scripts: no jsdom não há servidor e o axe não os avalia. */
function prepare(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<script\b[^>]*\/>/gi, "");
}

async function runAxe(html, route) {
  const dom = new JSDOM(prepare(html), {
    url: `https://camada-zero-one.vercel.app${route}`,
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const { window } = dom;
  window.eval(axeSource);
  const result = await window.axe.run(window.document, {
    resultTypes: ["violations"],
    runOnly: {
      type: "tag",
      values: [
        "wcag2a",
        "wcag2aa",
        "wcag21a",
        "wcag21aa",
        "wcag22aa",
        "best-practice",
      ],
    },
  });
  dom.window.close();
  return result.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.length,
    target: v.nodes[0]?.target?.join(" ") ?? "",
  }));
}

// ──────────────────────────────────────────────────────────── relatório

const results = [];
for (const { file, route } of pages) {
  const html = readFileSync(file, "utf8");
  // O Next cria esta página internamente para o fallback de erros globais.
  // Não é uma rota da aplicação e não usa o layout nem os estilos do projeto;
  // o app/global-error.tsx mantém o HTML próprio dessa fronteira.
  if (/<html[^>]*id="__next_error__"/.test(html)) continue;
  const structural = structuralChecks(html);
  const violations = JSDOM && axeSource ? await runAxe(html, route) : [];
  results.push({ route, structural, violations });
}

const serious = [];
const minor = [];
const structural = [];
for (const result of results) {
  for (const violation of result.violations) {
    const entry = { ...violation, route: result.route };
    if (violation.impact === "serious" || violation.impact === "critical")
      serious.push(entry);
    else minor.push(entry);
  }
  for (const issue of result.structural)
    structural.push({ route: result.route, issue });
}

function group(list) {
  const byId = new Map();
  for (const item of list) {
    if (!byId.has(item.id)) byId.set(item.id, { ...item, routes: [] });
    byId.get(item.id).routes.push(item.route);
  }
  return [...byId.values()];
}

if (asJson) {
  console.log(
    JSON.stringify(
      {
        pages: results.length,
        axe: Boolean(JSDOM && axeSource),
        serious,
        minor,
        structural,
      },
      null,
      2,
    ),
  );
} else {
  console.log(`check-a11y: ${results.length} página(s) analisada(s)`);
  console.log(
    JSDOM && axeSource
      ? `axe-core: ativo (jsdom ${"instalado"})`
      : "axe-core: inativo — instala o jsdom (`npm i -D jsdom`) para correr as regras WCAG.",
  );

  if (serious.length === 0 && minor.length === 0) {
    if (JSDOM && axeSource) console.log("\naxe-core: sem violações.");
  } else {
    for (const [label, list] of [
      ["Graves (bloqueiam o lançamento)", serious],
      ["Menores", minor],
    ]) {
      if (list.length === 0) continue;
      console.log(`\n${label}:`);
      for (const violation of group(list)) {
        console.log(
          `  ✗ [${violation.impact}] ${violation.id} — ${violation.help}`,
        );
        console.log(
          `    ${violation.routes.length} página(s): ${violation.routes.slice(0, 4).join(", ")}`,
        );
        if (violation.target) console.log(`    ex.: ${violation.target}`);
      }
    }
  }

  if (structural.length > 0) {
    console.log("\nEstrutura:");
    for (const { route, issue } of structural)
      console.log(`  ✗ ${route} — ${issue}`);
  } else {
    console.log(
      "\nEstrutura: sem problemas (lang, main, h1, salto, títulos, diálogos, rótulos, alt).",
    );
  }
}

const blocking = serious.length + structural.length;
console.log(
  `\nResumo: ${serious.length} grave(s), ${minor.length} menor(es), ${structural.length} estrutural(is).`,
);

process.exit(blocking > 0 ? 1 : 0);
