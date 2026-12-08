/**
 * Testes de links internos — `content/`.
 *
 * Qualquer link relativo escrito em Markdown tem de resolver para uma rota
 * que exista. A wiki usa slugs em duas partes (`redes/dns-explicado`), por
 * isso um link `/wiki/dns-explicado` dá 404 — este teste apanha isso antes
 * do build.
 *
 * Também valida imagens referenciadas em Markdown (`public/assets/...`).
 */

import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { loadModule } from "./content-fixtures";

const wiki = loadModule("wiki");
const resources = loadModule("recursos");
const labs = loadModule("laboratorios");
const all = [...wiki, ...resources, ...labs];

const wikiPaths = new Set(wiki.map((f) => `/wiki/${f.slug.join("/")}`));
const resourcePaths = new Set(
  resources.map((f) => `/recursos/${f.slug.join("/")}`),
);
const labPaths = new Set(labs.map((f) => `/laboratorios/${f.slug.join("/")}`));

const STATIC_PATHS = new Set([
  "/",
  "/wiki",
  "/recursos",
  "/laboratorios",
  "/projetos",
  "/regulamento",
  "/codigo-de-conduta",
  "/politica-de-privacidade",
  "/politica-de-cookies",
]);

const LINK = /\]\((\/[^)\s]+)\)/g;
const IMAGE = /!\[[^\]]*\]\((\/[^)\s]+)\)/g;

function links(body: string): string[] {
  return [...body.matchAll(LINK)]
    .map((m) => m[1])
    .filter((href) => !href.startsWith("//"));
}

function resolves(href: string): boolean {
  const path = href.split("#")[0].split("?")[0].replace(/\/$/, "") || "/";

  return (
    STATIC_PATHS.has(path) ||
    wikiPaths.has(path) ||
    resourcePaths.has(path) ||
    labPaths.has(path) ||
    existsSync(join(process.cwd(), "public", path))
  );
}

describe("content/ — links internos", () => {
  it("todos os links relativos resolvem para uma rota existente", () => {
    const broken: string[] = [];

    for (const file of all) {
      for (const href of links(file.body)) {
        if (!resolves(href)) broken.push(`${file.rel} → ${href}`);
      }
    }

    expect(broken).toEqual([]);
  });

  it("todos os links relativos são caminhos absolutos e limpos", () => {
    const suspicious: string[] = [];

    for (const file of all) {
      for (const href of links(file.body)) {
        if (href.includes("..") || href.includes(".md")) {
          suspicious.push(`${file.rel} → ${href}`);
        }
      }
    }

    expect(suspicious).toEqual([]);
  });

  it("todas as imagens referenciadas existem em public/", () => {
    const missing: string[] = [];

    for (const file of all) {
      for (const match of file.body.matchAll(IMAGE)) {
        const src = match[1];
        if (!existsSync(join(process.cwd(), "public", src))) {
          missing.push(`${file.rel} → ${src}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it("cada artigo da wiki é alcançável a partir de pelo menos um link interno", () => {
    const linked = new Set<string>();
    for (const file of all) {
      for (const href of links(file.body)) {
        linked.add(href.split("#")[0].replace(/\/$/, ""));
      }
    }

    const orphans = [...wikiPaths].filter((path) => !linked.has(path));
    expect(orphans).toEqual([]);
  });
});

describe("docs/legal — índices internos", () => {
  const LEGAL_DIR = join(process.cwd(), "docs", "legal");

  // Mesma função usada por MarkdownContent para gerar as âncoras.
  function slugify(text: string): string {
    return text
      .toLocaleLowerCase("pt-PT")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  const files = readdirSync(LEGAL_DIR).filter((name) => name.endsWith(".md"));

  it("tem os quatro documentos", () => {
    expect(files.length).toBe(4);
  });

  it.each(files)(
    "%s — cada âncora do índice aponta para um título existente",
    (name) => {
      const source = readFileSync(join(LEGAL_DIR, name), "utf8");
      const headings = new Set(
        [...source.matchAll(/^#{1,4}\s+(.+)$/gm)].map((m) => slugify(m[1])),
      );
      const anchors = [...source.matchAll(/\]\(#([a-z0-9-]+)\)/g)].map(
        (m) => m[1],
      );

      const broken = anchors.filter((anchor) => !headings.has(anchor));
      expect(broken).toEqual([]);
    },
  );

  it.each(files)("%s — tem um H1 único", (name) => {
    const source = readFileSync(join(LEGAL_DIR, name), "utf8");
    const h1 = source.match(/^#\s+.+$/gm) ?? [];
    expect(h1.length).toBe(1);
  });
});
