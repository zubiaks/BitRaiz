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
    throw new Error(`O projeto "${sourcePath}" não contém frontmatter válido.`);
  }

  const metadata = (load(match[1]) ?? {}) as Record<string, unknown>;

  return { metadata, content: match[2].trim() };
}

function toStringArray(value: unknown): string[] {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value
      .map(String)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function optionalString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isValidDate(value: unknown): boolean {
  if (!value || typeof value !== "string") return false;
  return !Number.isNaN(Date.parse(value));
}

function required(
  metadata: Record<string, unknown>,
  field: string,
  sourcePath: string,
) {
  const value = metadata[field];

  if (value === undefined || value === null || String(value).trim() === "") {
    throw new Error(
      `Falta o metadado obrigatório "${field}" no projeto "${sourcePath}".`,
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

  const publishedAt = String(required(metadata, "publishedAt", sourcePath));
  const updatedAt = String(required(metadata, "updatedAt", sourcePath));

  if (!isValidDate(publishedAt)) {
    throw new Error(`publishedAt inválido em ${sourcePath}.`);
  }

  if (!isValidDate(updatedAt)) {
    throw new Error(`updatedAt inválido em ${sourcePath}.`);
  }

  const author =
    typeof metadata.author === "string" ? metadata.author.trim() : "Zubiaks";
  const reviewer =
    typeof metadata.reviewer === "string" ? metadata.reviewer.trim() : "";
  const reviewedAt =
    typeof metadata.reviewedAt === "string" ? metadata.reviewedAt.trim() : "";

  if ((reviewer && !reviewedAt) || (!reviewer && reviewedAt)) {
    throw new Error(
      `Revisão incompleta em ${sourcePath}: reviewer e reviewedAt devem ser usados em conjunto.`,
    );
  }
  if (reviewedAt && !isValidDate(reviewedAt)) {
    throw new Error(`reviewedAt inválido em ${sourcePath}.`);
  }

  return {
    id: String(required(metadata, "id", sourcePath)),

    title: String(required(metadata, "title", sourcePath)),

    description: String(required(metadata, "description", sourcePath)),

    category: String(required(metadata, "category", sourcePath)),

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
        `ID duplicado "${project.id}" encontrado em "${existing}" e "${project.sourcePath}".`,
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

      if (!entry.name.endsWith(".md")) return [];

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

export async function getProjects(): Promise<Project[]> {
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
}

export async function getProject(slug: string[]): Promise<Project | null> {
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
}
