/**
 * BitRaiz
 *
 * Responsabilidade:
 * Carregar, validar e disponibilizar projetos
 * armazenados em content/projetos/.
 *
 * Dependências:
 * - node:fs/promises
 * - node:path
 * - react (cache)
 * - js-yaml
 * - server-only
 *
 * Utilizado por:
 * - app/projetos/page.tsx
 * - app/projetos/[...slug]/page.tsx
 * - app/sitemap.ts
 *
 * Regras:
 * - IDs únicos
 * - Frontmatter obrigatório
 * - Datas válidas
 * - Estado válido
 * - Template e README ignorados
 */

import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { load } from "js-yaml";

import { shouldIgnoreFile } from "./loader-utils";

export type ProjectStatus =
  "Em desenvolvimento" | "Em pausa" | "Concluído" | "Arquivado";

export type Project = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: ProjectStatus;
  featured: boolean;
  tags: string[];
  stack: string[];
  repository: string;
  website: string;
  license: string;
  relatedArticles: string[];
  relatedResources: string[];
  relatedLabs: string[];
  publishedAt: string;
  updatedAt: string;
  author: string;
  reviewer: string;
  reviewedAt: string;
  slug: string[];
  content: string;
  sourcePath: string;
};

const PROJECTS_ROOT = path.join(process.cwd(), "content", "projetos");

const VALID_STATUSES: ProjectStatus[] = [
  "Em desenvolvimento",
  "Em pausa",
  "Concluído",
  "Arquivado",
];

function parseFrontmatter(source: string, sourcePath: string) {
  const cleanSource = source.replace(/^\uFEFF/, "");

  const match = cleanSource.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);

  if (!match) {
    throw new Error(`O projeto “${sourcePath}” não contém frontmatter válido.`);
  }

  const metadata = (load(match[1]) ?? {}) as Record<string, unknown>;
  const content = match[2].trim();

  if (!content) {
    throw new Error(`O projeto “${sourcePath}” não possui conteúdo.`);
  }

  return { metadata, content };
}

function toStringArray(value: unknown): string[] {
  if (!value) return [];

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

function optionalString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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
      `Falta o metadado obrigatório “${field}” no projeto “${sourcePath}”.`,
    );
  }

  return value;
}

function toProject(source: string, slug: string[]): Project {
  const sourcePath = `${slug.join("/")}.md`;

  const { metadata, content } = parseFrontmatter(source, sourcePath);

  const status = (metadata.status as ProjectStatus) ?? "Em desenvolvimento";

  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Estado inválido em ${sourcePath}.`);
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
    status,
    featured: metadata.featured === true,
    tags: toStringArray(metadata.tags),
    stack: toStringArray(metadata.stack),
    repository: optionalString(metadata.repository),
    website: optionalString(metadata.website),
    license: optionalString(metadata.license),
    relatedArticles: toStringArray(metadata.relatedArticles),
    relatedResources: toStringArray(metadata.relatedResources),
    relatedLabs: toStringArray(metadata.relatedLabs),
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

function validateUniqueIds(projects: Project[]) {
  const ids = new Map<string, string>();

  for (const project of projects) {
    const existing = ids.get(project.id);

    if (existing) {
      throw new Error(
        `ID duplicado “${project.id}” encontrado em “${existing}” e “${project.sourcePath}”.`,
      );
    }

    ids.set(project.id, project.sourcePath);
  }
}

async function walk(
  directory: string,
  segments: string[] = [],
): Promise<Project[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });

  const projects = await Promise.all(
    entries.map(async (entry) => {
      if (shouldIgnoreFile(entry.name)) return [];

      if (entry.isDirectory()) {
        return walk(path.join(directory, entry.name), [
          ...segments,
          entry.name,
        ]);
      }

      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".md")) {
        return [];
      }

      const slug = [...segments, entry.name.replace(/\.md$/i, "")];

      const source = await fs.readFile(
        path.join(directory, entry.name),
        "utf8",
      );

      return [toProject(source, slug)];
    }),
  );

  return projects.flat();
}

export const getProjects = cache(async (): Promise<Project[]> => {
  try {
    const projects = await walk(PROJECTS_ROOT);

    validateUniqueIds(projects);

    return projects.sort((first, second) =>
      first.title.localeCompare(second.title, "pt-PT"),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
});

export const getProject = cache(
  async (slug: string[]): Promise<Project | null> => {
    if (slug.length === 0) return null;

    const safeSegments = slug.filter((segment) => /^[a-z0-9-]+$/.test(segment));

    if (safeSegments.length !== slug.length) return null;

    const filePath = path.resolve(PROJECTS_ROOT, ...safeSegments) + ".md";

    const relativePath = path.relative(PROJECTS_ROOT, filePath);

    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      return null;
    }

    try {
      const source = await fs.readFile(filePath, "utf8");

      return toProject(source, safeSegments);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  },
);
