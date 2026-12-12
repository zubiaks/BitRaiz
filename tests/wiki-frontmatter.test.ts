/**
 * Testes de frontmatter — Wiki.
 *
 * Valida o contrato de `lib/wiki.ts` sobre os ficheiros reais de
 * `content/wiki/`: campos obrigatórios, datas coerentes, ID no formato
 * `article-*`, referências cruzadas existentes.
 */

import { describe, it, expect } from "vitest";

import { loadModule, toStringList } from "./content-fixtures";

const articles = loadModule("wiki");

const REQUIRED = [
  "title",
  "description",
  "category",
  "difficulty",
  "publishedAt",
  "updatedAt",
];

const DIFFICULTIES = ["Iniciação", "Intermédio", "Avançado"];

function field(file: (typeof articles)[number], name: string): string {
  const value = file.metadata[name];
  return value === undefined || value === null ? "" : String(value).trim();
}

function isDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  );
}

describe("content/wiki — frontmatter", () => {
  it("tem artigos publicados", () => {
    expect(articles.length).toBeGreaterThan(0);
  });

  it("cada ficheiro tem frontmatter interpretável", () => {
    for (const file of articles) {
      expect(Object.keys(file.metadata).length, file.rel).toBeGreaterThan(0);
      expect(file.body.length, `${file.rel} sem conteúdo`).toBeGreaterThan(0);
    }
  });

  it.each(REQUIRED)('todos os artigos têm "%s"', (name) => {
    const missing = articles
      .filter((file) => !field(file, name))
      .map((file) => file.rel);
    expect(missing).toEqual([]);
  });

  it.each(articles.map((file) => [file.rel, file] as const))(
    "%s tem dificuldade válida",
    (_rel, file) => {
      expect(DIFFICULTIES).toContain(field(file, "difficulty"));
    },
  );

  it.each(articles.map((file) => [file.rel, file] as const))(
    "%s tem datas válidas e coerentes",
    (_rel, file) => {
      const publishedAt = field(file, "publishedAt");
      const updatedAt = field(file, "updatedAt");

      expect(isDate(publishedAt), `publishedAt: ${publishedAt}`).toBe(true);
      expect(isDate(updatedAt), `updatedAt: ${updatedAt}`).toBe(true);
      expect(
        Date.parse(`${updatedAt}T00:00:00Z`) >=
          Date.parse(`${publishedAt}T00:00:00Z`),
        "updatedAt anterior a publishedAt",
      ).toBe(true);
    },
  );

  it.each(articles.map((file) => [file.rel, file] as const))(
    "%s tem ID estável no formato article-*",
    (_rel, file) => {
      const id = field(file, "id") || `article-${file.slug.join("-")}`;
      expect(id).toMatch(/^article-[a-z0-9-]+$/);
    },
  );

  it("não há IDs de artigo duplicados", () => {
    const ids = articles.map(
      (file) => field(file, "id") || `article-${file.slug.join("-")}`,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("não há slugs duplicados", () => {
    const slugs = articles.map((file) => file.slug.join("/"));
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('"featured" é booleano ou vazio', () => {
    for (const file of articles) {
      const value = field(file, "featured");
      expect(["", "true", "false", "True", "False"]).toContain(value);
    }
  });

  it("a revisão usa reviewer e reviewedAt em conjunto", () => {
    const incomplete: string[] = [];

    for (const file of articles) {
      const reviewer = field(file, "reviewer");
      const reviewedAt = field(file, "reviewedAt");
      if ((reviewer && !reviewedAt) || (!reviewer && reviewedAt)) {
        incomplete.push(file.rel);
      }
      if (reviewedAt) {
        expect(isDate(reviewedAt), `${file.rel}: reviewedAt`).toBe(true);
        expect(
          Date.parse(`${reviewedAt}T00:00:00Z`) >=
            Date.parse(`${field(file, "publishedAt")}T00:00:00Z`),
          `${file.rel}: reviewedAt anterior a publishedAt`,
        ).toBe(true);
      }
    }

    expect(incomplete).toEqual([]);
  });

  it("todos os artigos têm uma secção de fontes", () => {
    const missing = articles
      .filter(
        (file) =>
          !/^##\s+Fontes\b/m.test(file.body) &&
          !/^##\s+Fonte\b/m.test(file.body) &&
          !/^##\s+Fonte normativa\b/m.test(file.body),
      )
      .map((file) => file.rel);
    expect(missing).toEqual([]);
  });

  it('"relatedResources" e "relatedLabs" apontam para conteúdo existente', () => {
    const resources = new Set(
      loadModule("recursos").map((file) => file.slug.join("/")),
    );
    const resourceTitles = new Set(
      loadModule("recursos").map((file) => field(file, "title")),
    );
    const labs = new Set(
      loadModule("laboratorios").map((file) => file.slug.join("/")),
    );
    const labIds = new Set(
      loadModule("laboratorios").map((file) => field(file, "id")),
    );

    const dangling: string[] = [];

    for (const file of articles) {
      for (const ref of toStringList(file.metadata.relatedResources)) {
        const lastSegment = ref.split("/").pop() ?? ref;
        const known =
          resources.has(ref) ||
          [...resources].some((slug) => slug.endsWith(`/${lastSegment}`)) ||
          resourceTitles.has(ref);
        if (!known) dangling.push(`${file.rel} → recurso "${ref}"`);
      }

      for (const ref of toStringList(file.metadata.relatedLabs)) {
        const lastSegment = ref.split("/").pop() ?? ref;
        const known =
          labs.has(ref) ||
          labIds.has(ref) ||
          [...labs].some((slug) => slug.endsWith(`/${lastSegment}`));
        if (!known) dangling.push(`${file.rel} → laboratório "${ref}"`);
      }
    }

    expect(dangling).toEqual([]);
  });
});
