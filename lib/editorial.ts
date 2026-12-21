/**
 * BitRaiz
 *
 * Módulo: núcleo editorial partilhado (/blogs e /reviews).
 *
 * Responsabilidade:
 * - Definir o modelo de domínio editorial com discriminação por `kind`
 *   ("blog" | "review");
 * - Partilhar parsing, validação e leitura de ficheiros Markdown com
 *   frontmatter entre os dois loaders de área;
 * - Manter as duas áreas visualmente distintas, mas com a mesma estrutura
 *   de dados subjacente.
 *
 * Convenção seguida da base:
 * - Conteúdo em ficheiros Markdown com frontmatter em `content/<area>/`;
 * - Um artigo por ficheiro; README/TEMPLATE/ocultos ignorados;
 * - IDs estáveis e slugs únicos por `kind`;
 * - Validação manual (sem zod), alinhada com as convenções atuais.
 */

import "server-only";

import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";

import { shouldIgnoreFile } from "./loader-utils";

export type EditorialKind = "blog" | "review";

export type EditorialStatus = "draft" | "in_review" | "published" | "archived";

export type ReviewVerdict =
  "recommended" | "worth_with_caveats" | "wait_for_updates" | "skip";

export interface EditorialBase {
  id: string;
  kind: EditorialKind;
  slug: string[];
  title: string;
  subtitle: string | null;
  description: string;
  body: string;
  coverImageUrl: string | null;
  coverAlt: string | null;
  author: string;
  tags: string[];
  category: string;
  status: EditorialStatus;
  readingTimeMinutes: number;
  featured: boolean;
  publishedAt: string;
  editedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogEntry extends EditorialBase {
  kind: "blog";
  seriesSlug: string | null;
  readingLevel: "geral" | "intermedio" | "tecnico" | null;
}

export interface ReviewEntry extends EditorialBase {
  kind: "review";
  subjectName: string;
  subjectCategory:
    "hardware" | "software" | "jogo" | "servico" | "livro" | "outro";
  verdict: ReviewVerdict;
  score: number;
  scoreBreakdown: Array<{ label: string; score: number }>;
  pros: string[];
  cons: string[];
  testedVersion: string | null;
  testedHardware: string | null;
  disclosure: string | null;
}

export type EditorialEntry = BlogEntry | ReviewEntry;

const VALID_KINDS: EditorialKind[] = ["blog", "review"];
const VALID_STATUSES: EditorialStatus[] = [
  "draft",
  "in_review",
  "published",
  "archived",
];
const VALID_REVIEW_VERDICTS: ReviewVerdict[] = [
  "recommended",
  "worth_with_caveats",
  "wait_for_updates",
  "skip",
];
const VALID_REVIEW_CATEGORIES: ReviewEntry["subjectCategory"][] = [
  "hardware",
  "software",
  "jogo",
  "servico",
  "livro",
  "outro",
];
const VALID_READING_LEVELS: BlogEntry["readingLevel"][] = [
  "geral",
  "intermedio",
  "tecnico",
];

type FrontmatterMetadata = Record<string, string>;

function parseList(value: string | undefined): string[] {
  if (!value?.trim()) {
    return [];
  }

  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

function parseBoolean(
  value: string | undefined,
  defaultValue = false,
): boolean {
  if (value === undefined || value === "") {
    return defaultValue;
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  throw new Error(`Valor booleano inválido: “${value}”. Use true ou false.`);
}

function parseIntField(
  value: string | undefined,
  defaultValue: number,
  sourcePath: string,
): number {
  if (!value?.trim()) {
    return defaultValue;
  }

  const parsed = Number(value.trim());

  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
    throw new Error(
      `Valor numérico inválido no ficheiro “${sourcePath}”: “${value}”.`,
    );
  }

  return parsed;
}

function parseScore(value: string | undefined, sourcePath: string): number {
  if (!value?.trim()) {
    throw new Error(`Falta a pontuação “score” na review “${sourcePath}”.`);
  }

  const parsed = Number(value.trim());

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10) {
    throw new Error(
      `Pontuação “score” fora do intervalo 0 a 10 na review “${sourcePath}”: “${value}”.`,
    );
  }

  const doubled = Math.round(parsed * 2);

  if (doubled / 2 !== parsed) {
    throw new Error(
      `Pontuação “score” deve avançar em passos de 0.5 na review “${sourcePath}”: “${value}”.`,
    );
  }

  return parsed;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function required(
  metadata: FrontmatterMetadata,
  field: string,
  sourcePath: string,
): string {
  const value = metadata[field]?.trim();

  if (!value) {
    throw new Error(
      `Falta o metadado obrigatório “${field}” no ficheiro “${sourcePath}”.`,
    );
  }

  return value;
}

function parseFrontmatter(
  source: string,
  sourcePath: string,
): { metadata: FrontmatterMetadata; content: string } {
  const cleanSource = source.replace(/^\uFEFF/, "");

  const match = cleanSource.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);

  if (!match) {
    throw new Error(
      `O ficheiro “${sourcePath}” não contém frontmatter válido.`,
    );
  }

  const metadata = Object.fromEntries(
    match[1]
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf(":");

        if (separator < 0) {
          throw new Error(
            `Metadado inválido no ficheiro “${sourcePath}”: ${line}`,
          );
        }

        const key = line.slice(0, separator).trim();
        const value = line.slice(separator + 1).trim();

        if (!key) {
          throw new Error(
            `Chave de metadado vazia no ficheiro “${sourcePath}”.`,
          );
        }

        return [key, value];
      }),
  );

  const content = match[2].trim();

  if (!content) {
    throw new Error(`O ficheiro “${sourcePath}” não possui conteúdo.`);
  }

  return { metadata, content };
}

function parseScoreBreakdown(
  value: string | undefined,
  sourcePath: string,
): Array<{ label: string; score: number }> {
  if (!value?.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);

    if (!Array.isArray(parsed)) {
      throw new Error();
    }

    return parsed.map((item, index) => {
      if (
        !item ||
        typeof item.label !== "string" ||
        typeof item.score !== "number" ||
        item.score < 0 ||
        item.score > 10
      ) {
        throw new Error();
      }

      return { label: item.label, score: item.score };
    });
  } catch {
    throw new Error(
      `Metadado “score_breakdown” inválido no ficheiro “${sourcePath}”. Espera-se uma lista JSON de objetos com label e score.`,
    );
  }
}

function assertUniqueEntryId(
  entries: EditorialEntry[],
  sourcePath: string,
): void {
  const seen = new Set<string>();

  for (const entry of entries) {
    if (seen.has(entry.id)) {
      throw new Error(
        `ID editorial duplicado: “${entry.id}”. Encontrado em “${sourcePath}”.`,
      );
    }

    seen.add(entry.id);
  }
}

function assertUniqueSlugPerKind(entries: EditorialEntry[]): void {
  const seen = new Map<string, string>();

  for (const entry of entries) {
    const key = `${entry.kind}:${entry.slug.join("/")}`;
    const previous = seen.get(key);

    if (previous) {
      throw new Error(
        `Slug duplicado para a área “${entry.kind}”: “${entry.slug.join(
          "/",
        )}”. Encontrado em “${previous}”.`,
      );
    }

    seen.set(key, entry.id);
  }
}

export function toEditorialEntry(
  source: string,
  slug: string[],
  kind: EditorialKind,
): EditorialEntry {
  const sourcePath = `${slug.join("/")}.md`;
  const { metadata, content: body } = parseFrontmatter(source, sourcePath);

  const id = required(metadata, "id", sourcePath);
  const title = required(metadata, "title", sourcePath);
  const description = required(metadata, "description", sourcePath);
  const category = required(metadata, "category", sourcePath);
  const publishedAt = required(metadata, "publishedAt", sourcePath);
  const updatedAt = required(metadata, "updatedAt", sourcePath);

  if (!VALID_KINDS.includes(kind)) {
    throw new Error(
      `Tipo editorial inválido no ficheiro “${sourcePath}”: “${kind}”.`,
    );
  }

  if (!isValidDate(publishedAt)) {
    throw new Error(
      `Data publishedAt inválida no ficheiro “${sourcePath}”: “${publishedAt}”.`,
    );
  }

  if (!isValidDate(updatedAt)) {
    throw new Error(
      `Data updatedAt inválida no ficheiro “${sourcePath}”: “${updatedAt}”.`,
    );
  }

  if (
    Date.parse(`${updatedAt}T00:00:00Z`) <
    Date.parse(`${publishedAt}T00:00:00Z`)
  ) {
    throw new Error(
      `updatedAt não pode ser anterior a publishedAt no ficheiro “${sourcePath}”.`,
    );
  }

  const status =
    (metadata.status?.trim() as EditorialStatus | undefined) ?? "published";

  if (!VALID_STATUSES.includes(status)) {
    throw new Error(
      `Estado editorial inválido no ficheiro “${sourcePath}”: “${status}”.`,
    );
  }

  if (status === "published" && !publishedAt) {
    throw new Error(
      `publishedAt é obrigatório quando status é “published” no ficheiro “${sourcePath}”.`,
    );
  }

  const readingTimeMinutes = Math.max(
    1,
    parseIntField(metadata.reading_time_minutes, 1, sourcePath),
  );

  const subtitle = metadata.subtitle?.trim() || null;
  const coverImageUrl = metadata.cover_image_url?.trim() || null;
  const coverAlt = metadata.cover_alt?.trim() || null;
  const author = metadata.author?.trim() || "Zubiaks";
  const editedAt = metadata.edited_at?.trim() || null;

  const base: EditorialBase = {
    id,
    kind,
    slug,
    title,
    subtitle,
    description,
    body,
    coverImageUrl,
    coverAlt,
    author,
    tags: parseList(metadata.tags),
    category,
    status,
    readingTimeMinutes,
    featured: parseBoolean(metadata.featured, false),
    publishedAt,
    editedAt,
    createdAt: publishedAt,
    updatedAt,
  };

  if (kind === "blog") {
    const seriesSlug = metadata.series_slug?.trim() || null;
    const readingLevel =
      (metadata.reading_level?.trim() as
        "geral" | "intermedio" | "tecnico" | undefined) ?? null;

    if (readingLevel && !VALID_READING_LEVELS.includes(readingLevel)) {
      throw new Error(
        `Nível de leitura inválido no ficheiro “${sourcePath}”: “${readingLevel}”.`,
      );
    }

    return {
      ...base,
      kind: "blog",
      seriesSlug,
      readingLevel,
    } as BlogEntry;
  }

  const subjectName = required(metadata, "subject_name", sourcePath);
  const subjectCategory =
    (metadata.subject_category?.trim() as
      ReviewEntry["subjectCategory"] | undefined) ?? "outro";

  if (!VALID_REVIEW_CATEGORIES.includes(subjectCategory)) {
    throw new Error(
      `Categoria de assunto inválida no ficheiro “${sourcePath}”: “${subjectCategory}”.`,
    );
  }

  const verdict =
    (metadata.verdict?.trim() as ReviewVerdict | undefined) ?? "recommended";

  if (!VALID_REVIEW_VERDICTS.includes(verdict)) {
    throw new Error(
      `Veredito inválido no ficheiro “${sourcePath}”: “${verdict}”.`,
    );
  }

  const score = parseScore(metadata.score, sourcePath);
  const scoreBreakdown = parseScoreBreakdown(
    metadata.score_breakdown,
    sourcePath,
  );
  const pros = parseList(metadata.pros);
  const cons = parseList(metadata.cons);
  const testedVersion = metadata.tested_version?.trim() || null;
  const testedHardware = metadata.tested_hardware?.trim() || null;
  const disclosure = metadata.disclosure?.trim() || null;

  if (status === "published" && pros.length === 0 && cons.length === 0) {
    throw new Error(
      `Uma review publicada deve ter pelo menos um “pro” ou um “con” no ficheiro “${sourcePath}”.`,
    );
  }

  return {
    ...base,
    kind: "review",
    subjectName,
    subjectCategory,
    verdict,
    score,
    scoreBreakdown,
    pros,
    cons,
    testedVersion,
    testedHardware,
    disclosure,
  } as ReviewEntry;
}

async function walk(
  directory: string,
  kind: EditorialKind,
  segments: string[] = [],
): Promise<EditorialEntry[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });

  const items = await Promise.all(
    entries.map(async (entry) => {
      if (shouldIgnoreFile(entry.name)) {
        return [];
      }

      if (entry.isDirectory()) {
        return walk(path.join(directory, entry.name), kind, [
          ...segments,
          entry.name,
        ]);
      }

      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".md")) {
        return [];
      }

      const fileSlug = entry.name.replace(/\.md$/i, "");
      const slug = [...segments, fileSlug];
      const fullPath = path.join(directory, entry.name);
      const source = await fs.readFile(fullPath, "utf8");

      return [toEditorialEntry(source, slug, kind)];
    }),
  );

  return items.flat();
}

export function createEditorialLoader<T extends EditorialEntry>(
  root: string,
  kind: T["kind"],
) {
  const getAll = cache(async (): Promise<T[]> => {
    try {
      const entries = await walk(root, kind as EditorialKind);

      assertUniqueEntryId(entries, root);
      assertUniqueSlugPerKind(entries);

      return entries.sort((first, second) =>
        first.title.localeCompare(second.title, "pt-PT"),
      ) as T[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return [];
      }

      throw error;
    }
  });

  const getBySlug = cache(async (slug: string[]): Promise<T | null> => {
    if (
      slug.length === 0 ||
      slug.some((segment) => !/^[a-z0-9-]+$/.test(segment))
    ) {
      return null;
    }

    const filePath = path.resolve(root, ...slug) + ".md";
    const relativePath = path.relative(root, filePath);

    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
      return null;
    }

    try {
      const source = await fs.readFile(filePath, "utf8");
      return toEditorialEntry(source, slug, kind as EditorialKind) as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return null;
      }

      throw error;
    }
  });

  return { getAll, getBySlug };
}
