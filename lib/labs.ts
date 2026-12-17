/**
 * BitRaiz
 *
 * Responsabilidade:
 * Carregar, validar e disponibilizar laboratórios
 * armazenados em content/laboratorios/.
 *
 * Dependências:
 * - node:fs/promises
 * - node:path
 * - react (cache)
 * - js-yaml
 * - server-only
 *
 * Utilizado por:
 * - app/laboratorios/page.tsx
 * - app/laboratorios/[...slug]/page.tsx
 * - lib/relationships.ts
 *
 * Regras:
 * - IDs únicos
 * - Frontmatter obrigatório
 * - Datas válidas
 * - Template ignorado
 * - README ignorado
 */

import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { load } from "js-yaml";

import { shouldIgnoreFile } from "./loader-utils";

export type LabStatus =
  | "Rascunho"
  | "Em revisão"
  | "Publicado"
  | "Necessita de atualização"
  | "Arquivado";

export type LabDifficulty = "Iniciação" | "Intermédio" | "Avançado";

export type Lab = {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: LabDifficulty;
  estimatedTime: number;
  status: LabStatus;
  featured: boolean;
  tags: string[];
  relatedArticles: string[];
  relatedResources: string[];
  prerequisites: string[];
  nextLab: string[];
  publishedAt: string;
  updatedAt: string;
  author: string;
  reviewer: string;
  reviewedAt: string;
  slug: string[];
  content: string;
  sourcePath: string;
};

const LABS_ROOT = path.join(process.cwd(), "content", "laboratorios");

const VALID_DIFFICULTIES: LabDifficulty[] = [
  "Iniciação",
  "Intermédio",
  "Avançado",
];

const VALID_STATUSES: LabStatus[] = [
  "Rascunho",
  "Em revisão",
  "Publicado",
  "Necessita de atualização",
  "Arquivado",
];

function parseFrontmatter(source: string, sourcePath: string) {
  const cleanSource = source.replace(/^\uFEFF/, "");

  const match = cleanSource.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);

  if (!match) {
    throw new Error(
      `O laboratório “${sourcePath}” não contém frontmatter válido.`,
    );
  }

  const metadata = (load(match[1]) ?? {}) as Record<string, unknown>;
  const content = match[2].trim();

  if (!content) {
    throw new Error(`O laboratório “${sourcePath}” não possui conteúdo.`);
  }

  return {
    metadata,
    content,
  };
}

function toStringArray(value: unknown): string[] {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return [
      ...new Set(
        value
          .map(String)
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ];
  }

  if (typeof value === "string") {
    return [
      ...new Set(
        value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ];
  }

  return [];
}

function toIsoDateString(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "string") {
    return value.trim();
  }
  return "";
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function required(
  metadata: Record<string, unknown>,
  field: string,
  sourcePath: string,
) {
  const value = metadata[field];

  if (value === undefined || value === null || String(value).trim() === "") {
    throw new Error(
      `Falta o metadado obrigatório “${field}” no laboratório “${sourcePath}”.`,
    );
  }

  return value;
}
function toLab(source: string, slug: string[]): Lab {
  const sourcePath = `${slug.join("/")}.md`;

  const { metadata, content } = parseFrontmatter(source, sourcePath);

  const difficulty = required(
    metadata,
    "difficulty",
    sourcePath,
  ) as LabDifficulty;

  if (!VALID_DIFFICULTIES.includes(difficulty)) {
    throw new Error(`Dificuldade inválida em ${sourcePath}.`);
  }

  const status = (metadata.status as LabStatus) ?? "Rascunho";

  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Estado inválido em ${sourcePath}.`);
  }

  const estimatedTime = Number.parseInt(
    String(required(metadata, "estimatedTime", sourcePath)),
    10,
  );

  if (Number.isNaN(estimatedTime) || estimatedTime <= 0) {
    throw new Error(`Tempo estimado inválido em ${sourcePath}.`);
  }

  const publishedAt = toIsoDateString(
    required(metadata, "publishedAt", sourcePath),
  );

  const updatedAt = toIsoDateString(
    required(metadata, "updatedAt", sourcePath),
  );

  if (!isValidDate(publishedAt)) {
    throw new Error(`publishedAt inválido em ${sourcePath}.`);
  }

  if (!isValidDate(updatedAt)) {
    throw new Error(`updatedAt inválido em ${sourcePath}.`);
  }

  if (
    Date.parse(`${updatedAt}T00:00:00Z`) <
    Date.parse(`${publishedAt}T00:00:00Z`)
  ) {
    throw new Error(
      `updatedAt não pode ser anterior a publishedAt em ${sourcePath}.`,
    );
  }

  const author =
    typeof metadata.author === "string" && metadata.author.trim()
      ? metadata.author.trim()
      : "Zubiaks";
  const reviewer =
    typeof metadata.reviewer === "string" ? metadata.reviewer.trim() : "";
  const reviewedAt = toIsoDateString(metadata.reviewedAt);

  if ((reviewer && !reviewedAt) || (!reviewer && reviewedAt)) {
    throw new Error(
      `Revisão incompleta em ${sourcePath}: reviewer e reviewedAt devem ser usados em conjunto.`,
    );
  }

  if (reviewedAt) {
    if (!isValidDate(reviewedAt)) {
      throw new Error(`reviewedAt inválido em ${sourcePath}.`);
    }
    if (
      Date.parse(`${reviewedAt}T00:00:00Z`) <
      Date.parse(`${publishedAt}T00:00:00Z`)
    ) {
      throw new Error(
        `reviewedAt não pode ser anterior a publishedAt em ${sourcePath}.`,
      );
    }
  }

  return {
    id: String(required(metadata, "id", sourcePath)).trim(),
    title: String(required(metadata, "title", sourcePath)).trim(),
    description: String(required(metadata, "description", sourcePath)).trim(),
    category: String(required(metadata, "category", sourcePath)).trim(),
    difficulty,
    estimatedTime,
    status,
    featured: metadata.featured === true,
    tags: toStringArray(metadata.tags),
    relatedArticles: toStringArray(metadata.relatedArticles),
    relatedResources: toStringArray(metadata.relatedResources),
    prerequisites: toStringArray(metadata.prerequisites),
    nextLab: toStringArray(metadata.nextLab),
    publishedAt,
    updatedAt,
    author,
    reviewer,
    reviewedAt,
    slug,
    content,
    sourcePath,
  };
}

function validateUniqueIds(labs: Lab[]) {
  const ids = new Map<string, string>();

  for (const lab of labs) {
    const existing = ids.get(lab.id);

    if (existing) {
      throw new Error(
        `ID duplicado “${lab.id}” encontrado em “${existing}” e “${lab.sourcePath}”.`,
      );
    }

    ids.set(lab.id, lab.sourcePath);
  }
}

async function walk(
  directory: string,
  segments: string[] = [],
): Promise<Lab[]> {
  const entries = await fs.readdir(directory, {
    withFileTypes: true,
  });

  const labs = await Promise.all(
    entries.map(async (entry) => {
      if (shouldIgnoreFile(entry.name)) {
        return [];
      }

      if (entry.isDirectory()) {
        return walk(path.join(directory, entry.name), [
          ...segments,
          entry.name,
        ]);
      }

      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".md")) {
        return [];
      }

      const fileSlug = entry.name.replace(/\.md$/i, "");

      const slug = [...segments, fileSlug];

      const source = await fs.readFile(
        path.join(directory, entry.name),
        "utf8",
      );

      return [toLab(source, slug)];
    }),
  );

  return labs.flat();
}

export const getLabs = cache(async (): Promise<Lab[]> => {
  try {
    const labs = await walk(LABS_ROOT);

    validateUniqueIds(labs);

    return labs.sort((first, second) =>
      first.title.localeCompare(second.title, "pt-PT"),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }

    throw error;
  }
});

export const getLab = cache(async (slug: string[]): Promise<Lab | null> => {
  if (slug.length === 0) {
    return null;
  }

  const safeSegments = slug.filter((segment) => /^[a-z0-9-]+$/.test(segment));

  if (safeSegments.length !== slug.length) {
    return null;
  }

  const filePath = path.resolve(LABS_ROOT, ...safeSegments) + ".md";

  const relativePath = path.relative(LABS_ROOT, filePath);

  if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    return null;
  }

  try {
    const source = await fs.readFile(filePath, "utf8");

    return toLab(source, safeSegments);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }

    throw error;
  }
});
