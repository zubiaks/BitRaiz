/**
 * Testes de frontmatter — Laboratórios.
 *
 * Valida o contrato de `lib/labs.ts` sobre `content/laboratorios/`:
 * campos obrigatórios, dificuldade, estado, tempo estimado, datas,
 * e a integridade da rede de referências (`prerequisites`, `nextLab`,
 * `relatedArticles`, `relatedResources`).
 */

import { describe, it, expect } from "vitest";

import { loadModule, toStringList } from "./content-fixtures";

const labs = loadModule("laboratorios");

const REQUIRED = [
  "id",
  "title",
  "description",
  "category",
  "difficulty",
  "estimatedTime",
  "publishedAt",
  "updatedAt",
];

const DIFFICULTIES = ["Iniciação", "Intermédio", "Avançado"];
const STATUSES = [
  "Rascunho",
  "Em revisão",
  "Publicado",
  "Necessita de atualização",
  "Arquivado",
];

type LabFile = (typeof labs)[number];

function field(file: LabFile, name: string): string {
  const value = file.metadata[name];
  return value === undefined || value === null ? "" : String(value).trim();
}

function isDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  );
}

const labsById = new Map(
  labs.map((file) => [field(file, "id"), file] as const),
);
const articleSlugs = new Set(
  loadModule("wiki").map((file) => file.slug.join("/")),
);
const resourceSlugs = new Set(
  loadModule("recursos").map((file) => file.slug.join("/")),
);
const publishedLabs = labs.filter(
  (file) => field(file, "status") === "Publicado",
);

describe("content/laboratorios — frontmatter", () => {
  it("tem laboratórios publicados", () => {
    expect(labs.length).toBeGreaterThan(0);
    expect(publishedLabs.length).toBeGreaterThan(0);
  });

  it.each(REQUIRED)('todos os laboratórios têm "%s"', (name) => {
    const missing = labs
      .filter((file) => !field(file, name))
      .map((file) => file.rel);
    expect(missing).toEqual([]);
  });

  it.each(labs.map((file) => [file.rel, file] as const))(
    "%s tem ID no formato lab-*",
    (_rel, file) => {
      expect(field(file, "id")).toMatch(/^lab-[a-z0-9-]+$/);
    },
  );

  it("não há IDs de laboratório duplicados", () => {
    expect(labsById.size).toBe(labs.length);
  });

  it.each(labs.map((file) => [file.rel, file] as const))(
    "%s tem dificuldade válida",
    (_rel, file) => {
      expect(DIFFICULTIES).toContain(field(file, "difficulty"));
    },
  );

  it.each(labs.map((file) => [file.rel, file] as const))(
    "%s tem estado válido",
    (_rel, file) => {
      expect(STATUSES).toContain(field(file, "status"));
    },
  );

  it.each(labs.map((file) => [file.rel, file] as const))(
    "%s tem tempo estimado numérico positivo",
    (_rel, file) => {
      const minutes = Number.parseInt(field(file, "estimatedTime"), 10);
      expect(Number.isNaN(minutes), "estimatedTime não é número").toBe(false);
      expect(minutes).toBeGreaterThan(0);
    },
  );

  it.each(labs.map((file) => [file.rel, file] as const))(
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

  it("a revisão usa reviewer e reviewedAt em conjunto", () => {
    const incomplete: string[] = [];

    for (const file of labs) {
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

  it("todos os laboratórios têm uma secção de fontes", () => {
    const missing = labs
      .filter((file) => !/^##\s+Fontes\b/m.test(file.body))
      .map((file) => file.rel);
    expect(missing).toEqual([]);
  });

  it.each(labs.map((file) => [file.rel, file] as const))(
    "%s tem pré-requisitos e próximos passos existentes",
    (_rel, file) => {
      const dangling: string[] = [];

      for (const ref of [
        ...toStringList(file.metadata.prerequisites),
        ...toStringList(file.metadata.nextLab),
      ]) {
        if (!labsById.has(ref)) dangling.push(ref);
      }

      expect(dangling).toEqual([]);
    },
  );

  it('não há ciclos diretos em "nextLab"', () => {
    const cycles: string[] = [];

    for (const file of labs) {
      const id = field(file, "id");

      for (const next of toStringList(file.metadata.nextLab)) {
        const target = labsById.get(next);
        if (target && toStringList(target.metadata.nextLab).includes(id)) {
          cycles.push(`${id} ⇄ ${next}`);
        }
      }
    }

    expect(cycles).toEqual([]);
  });

  it.each(labs.map((file) => [file.rel, file] as const))(
    '%s tem "relatedArticles" e "relatedResources" existentes',
    (_rel, file) => {
      const dangling: string[] = [];

      for (const ref of toStringList(file.metadata.relatedArticles)) {
        const lastSegment = ref.split("/").pop() ?? ref;
        const known =
          articleSlugs.has(ref) ||
          [...articleSlugs].some((slug) => slug.endsWith(`/${lastSegment}`));
        if (!known) dangling.push(`artigo "${ref}"`);
      }

      for (const ref of toStringList(file.metadata.relatedResources)) {
        const lastSegment = ref.split("/").pop() ?? ref;
        const known =
          resourceSlugs.has(ref) ||
          [...resourceSlugs].some((slug) => slug.endsWith(`/${lastSegment}`));
        if (!known) dangling.push(`recurso "${ref}"`);
      }

      expect(dangling).toEqual([]);
    },
  );

  it('"featured" é booleano ou vazio', () => {
    for (const file of labs) {
      const value = field(file, "featured");
      expect(["", "true", "false", "True", "False"]).toContain(value);
    }
  });
});
