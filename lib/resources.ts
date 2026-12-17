import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

import { shouldIgnoreFile } from "./loader-utils";

export type ResourceEntry = {
  title: string;
  description: string;
  category: string;
  license: string;
  platforms: string[];
  website: string;
  difficulty: "Iniciação" | "Intermédio" | "Avançado";
  tags: string[];
  publishedAt: string;
  updatedAt: string;
  author: string;
  reviewer: string;
  reviewedAt: string;
  featured: boolean;
  slug: string[];
  content: string;
};

const RESOURCES_ROOT = path.join(process.cwd(), "content", "recursos");

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function parseFrontmatter(source: string, relativePath: string) {
  const cleanSource = source.replace(/^\uFEFF/, "");
  const match = cleanSource.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    throw new Error(
      `O recurso “${relativePath}” não contém frontmatter válido.`,
    );
  }

  const metadata = Object.fromEntries(
    match[1]
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf(":");
        if (separator < 0) {
          throw new Error(`Metadado inválido em “${relativePath}”: ${line}`);
        }
        return [
          line.slice(0, separator).trim(),
          line.slice(separator + 1).trim(),
        ];
      }),
  );

  const content = match[2].trim();
  if (!content) {
    throw new Error(`O recurso “${relativePath}” não possui conteúdo.`);
  }

  return { metadata, content };
}

function required(
  metadata: Record<string, string>,
  field: string,
  relativePath: string,
) {
  const value = metadata[field]?.trim();
  if (!value) {
    throw new Error(
      `Falta o metadado “${field}” no recurso “${relativePath}”.`,
    );
  }
  return value;
}

function toResource(source: string, slug: string[]): ResourceEntry {
  const relativePath = slug.join("/");
  const { metadata, content } = parseFrontmatter(source, relativePath);
  const difficulty = required(
    metadata,
    "difficulty",
    relativePath,
  ) as ResourceEntry["difficulty"];
  if (!["Iniciação", "Intermédio", "Avançado"].includes(difficulty)) {
    throw new Error(`Dificuldade inválida no recurso “${relativePath}”.`);
  }

  const publishedAt = required(metadata, "publishedAt", relativePath);
  const updatedAt = required(metadata, "updatedAt", relativePath);

  if (!isValidDate(publishedAt)) {
    throw new Error(
      `Data publishedAt inválida no recurso “${relativePath}”: “${publishedAt}”.`,
    );
  }

  if (!isValidDate(updatedAt)) {
    throw new Error(
      `Data updatedAt inválida no recurso “${relativePath}”: “${updatedAt}”.`,
    );
  }

  if (
    Date.parse(`${updatedAt}T00:00:00Z`) <
    Date.parse(`${publishedAt}T00:00:00Z`)
  ) {
    throw new Error(
      `updatedAt não pode ser anterior a publishedAt no recurso “${relativePath}”.`,
    );
  }

  const reviewer = metadata.reviewer?.trim() || "";
  const reviewedAt = metadata.reviewedAt?.trim() || "";
  if ((reviewer && !reviewedAt) || (!reviewer && reviewedAt)) {
    throw new Error(
      `Revisão incompleta no recurso “${relativePath}”: reviewer e reviewedAt devem ser usados em conjunto.`,
    );
  }
  if (reviewedAt) {
    if (!isValidDate(reviewedAt)) {
      throw new Error(
        `Data reviewedAt inválida no recurso “${relativePath}”: “${reviewedAt}”.`,
      );
    }
    if (
      Date.parse(`${reviewedAt}T00:00:00Z`) <
      Date.parse(`${publishedAt}T00:00:00Z`)
    ) {
      throw new Error(
        `reviewedAt não pode ser anterior a publishedAt no recurso “${relativePath}”.`,
      );
    }
  }

  return {
    title: required(metadata, "title", relativePath),
    description: required(metadata, "description", relativePath),
    category: required(metadata, "category", relativePath),
    license: required(metadata, "license", relativePath),
    platforms: [
      ...new Set(
        required(metadata, "platforms", relativePath)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ],
    website: required(metadata, "website", relativePath),
    difficulty,
    tags: [
      ...new Set(
        required(metadata, "tags", relativePath)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ],
    publishedAt,
    updatedAt,
    author: metadata.author?.trim() || "Zubiaks",
    reviewer,
    reviewedAt,
    featured: metadata.featured === "true",
    slug,
    content,
  };
}

async function walk(
  directory: string,
  segments: string[] = [],
): Promise<ResourceEntry[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const resources = await Promise.all(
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
      return [toResource(source, slug)];
    }),
  );
  return resources.flat();
}

export const getResources = cache(async (): Promise<ResourceEntry[]> => {
  try {
    const resources = await walk(RESOURCES_ROOT);
    return resources.sort((a, b) => a.title.localeCompare(b.title, "pt-PT"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
});

export const getResource = cache(
  async (slug: string[]): Promise<ResourceEntry | null> => {
    if (
      slug.length === 0 ||
      slug.some((segment) => !/^[a-z0-9-]+$/.test(segment))
    ) {
      return null;
    }

    const filePath = path.resolve(RESOURCES_ROOT, ...slug) + ".md";
    const relativePath = path.relative(RESOURCES_ROOT, filePath);

    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      return null;
    }

    try {
      const source = await fs.readFile(filePath, "utf8");
      return toResource(source, slug);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  },
);
