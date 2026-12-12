/**
 * Testes de frontmatter — Recursos.
 *
 * Valida o contrato de `lib/resources.ts` sobre `content/recursos/`:
 * campos obrigatórios, URL oficial, plataformas, licença e datas.
 */

import { describe, it, expect } from "vitest";

import { loadModule, toStringList } from "./content-fixtures";

const resources = loadModule("recursos");

const REQUIRED = [
  "title",
  "description",
  "category",
  "license",
  "platforms",
  "website",
  "difficulty",
  "tags",
  "publishedAt",
  "updatedAt",
];

const DIFFICULTIES = ["Iniciação", "Intermédio", "Avançado"];

function field(file: (typeof resources)[number], name: string): string {
  const value = file.metadata[name];
  return value === undefined || value === null ? "" : String(value).trim();
}

function isDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  );
}

describe("content/recursos — frontmatter", () => {
  it("tem recursos publicados", () => {
    expect(resources.length).toBeGreaterThan(0);
  });

  it.each(REQUIRED)('todos os recursos têm "%s"', (name) => {
    const missing = resources
      .filter((file) => !field(file, name))
      .map((file) => file.rel);
    expect(missing).toEqual([]);
  });

  it.each(resources.map((file) => [file.rel, file] as const))(
    "%s tem website http(s) válido",
    (_rel, file) => {
      const website = field(file, "website");
      expect(website).toMatch(/^https?:\/\//);
      expect(() => new URL(website)).not.toThrow();
    },
  );

  it.each(resources.map((file) => [file.rel, file] as const))(
    "%s tem dificuldade válida",
    (_rel, file) => {
      expect(DIFFICULTIES).toContain(field(file, "difficulty"));
    },
  );

  it.each(resources.map((file) => [file.rel, file] as const))(
    "%s tem plataformas e tags não vazias",
    (_rel, file) => {
      expect(toStringList(file.metadata.platforms).length).toBeGreaterThan(0);
      expect(toStringList(file.metadata.tags).length).toBeGreaterThan(0);
    },
  );

  it.each(resources.map((file) => [file.rel, file] as const))(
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

  it('"featured" é booleano ou vazio', () => {
    for (const file of resources) {
      expect(["", "true", "false", "True", "False"]).toContain(
        field(file, "featured"),
      );
    }
  });

  it("não há slugs duplicados", () => {
    const slugs = resources.map((file) => file.slug.join("/"));
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("não há URLs de website repetidos", () => {
    const sites = resources.map((file) =>
      field(file, "website").replace(/\/$/, ""),
    );
    expect(new Set(sites).size).toBe(sites.length);
  });

  it("a revisão usa reviewer e reviewedAt em conjunto", () => {
    const incomplete: string[] = [];

    for (const file of resources) {
      const reviewer = field(file, "reviewer");
      const reviewedAt = field(file, "reviewedAt");
      if ((reviewer && !reviewedAt) || (!reviewer && reviewedAt)) {
        incomplete.push(file.rel);
      }
      if (reviewedAt) {
        expect(isDate(reviewedAt), `${file.rel}: reviewedAt`).toBe(true);
      }
    }

    expect(incomplete).toEqual([]);
  });
});
