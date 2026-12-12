/**
 * Testes de frontmatter — Projetos.
 *
 * Valida o contrato de `lib/projects.ts` sobre `content/projetos/`:
 * campos obrigatórios, estado válido, URLs e datas.
 */

import { describe, it, expect } from "vitest";

import { loadModule, toStringList } from "./content-fixtures";

const projects = loadModule("projetos");

const REQUIRED = [
  "id",
  "title",
  "description",
  "category",
  "status",
  "publishedAt",
  "updatedAt",
];

const STATUSES = ["Em desenvolvimento", "Em pausa", "Concluído", "Arquivado"];

function field(file: (typeof projects)[number], name: string): string {
  const value = file.metadata[name];
  return value === undefined || value === null ? "" : String(value).trim();
}

function isDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  );
}

describe("content/projetos — frontmatter", () => {
  it("tem projetos publicados", () => {
    expect(projects.length).toBeGreaterThan(0);
  });

  it.each(REQUIRED)('todos os projetos têm "%s"', (name) => {
    const missing = projects
      .filter((file) => !field(file, name))
      .map((file) => file.rel);
    expect(missing).toEqual([]);
  });

  it("os ids são únicos", () => {
    const ids = projects.map((file) => field(file, "id"));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(projects.map((file) => [file.rel, file] as const))(
    "%s tem estado válido",
    (_rel, file) => {
      expect(STATUSES).toContain(field(file, "status"));
    },
  );

  it.each(projects.map((file) => [file.rel, file] as const))(
    "%s tem datas válidas",
    (_rel, file) => {
      expect(isDate(field(file, "publishedAt"))).toBe(true);
      expect(isDate(field(file, "updatedAt"))).toBe(true);
    },
  );

  it.each(
    projects
      .filter((file) => field(file, "repository") || field(file, "website"))
      .map((file) => [file.rel, file] as const),
  )("%s tem URLs http(s) válidos", (_rel, file) => {
    for (const name of ["repository", "website"]) {
      const value = field(file, name);
      if (!value) continue;
      expect(value).toMatch(/^https?:\/\//);
      expect(() => new URL(value)).not.toThrow();
    }
  });

  it.each(projects.map((file) => [file.rel, file] as const))(
    "%s tem corpo Markdown",
    (_rel, file) => {
      expect(file.body.trim().length).toBeGreaterThan(0);
    },
  );

  it("as referências relacionadas não estão vazias", () => {
    const broken = projects
      .filter((file) => {
        const lists = [
          toStringList(file.metadata.relatedArticles),
          toStringList(file.metadata.relatedResources),
          toStringList(file.metadata.relatedLabs),
        ];
        return lists.some((list) => list.some((item) => !item.trim()));
      })
      .map((file) => file.rel);
    expect(broken).toEqual([]);
  });

  it("a revisão usa reviewer e reviewedAt em conjunto", () => {
    const incomplete: string[] = [];

    for (const file of projects) {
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
