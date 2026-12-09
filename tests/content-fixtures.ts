/**
 * Camada Zero
 *
 * Módulo: helpers partilhados pelos testes de frontmatter.
 *
 * Responsabilidade:
 * - Ler os `.md` de `content/`;
 * - Separar frontmatter (YAML) do corpo;
 * - Ignorar os mesmos ficheiros que os loaders ignoram.
 *
 * Os testes usam este módulo em vez de importar `lib/wiki.ts`,
 * `lib/resources.ts` ou `lib/labs.ts`: esses importam `server-only`,
 * que não existe fora do build do Next.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname, relative } from "node:path";
import { load } from "js-yaml";
import { JSON_SCHEMA } from "js-yaml";

import { shouldIgnoreFile } from "../lib/loader-utils";

export type ContentFile = {
  /** Caminho relativo a `content/`, com separadores `/`. */
  rel: string;
  /** Segmentos do slug (pasta + nome do ficheiro sem `.md`). */
  slug: string[];
  /** Frontmatter já interpretado como objeto. */
  metadata: Record<string, unknown>;
  /** Corpo Markdown, sem frontmatter. */
  body: string;
  raw: string;
};

export type ContentModule = "wiki" | "recursos" | "laboratorios" | "projetos";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

export function contentRoot(): string {
  return join(process.cwd(), "content");
}

function walk(dir: string): string[] {
  const out: string[] = [];

  for (const entry of readdirSync(dir)) {
    if (shouldIgnoreFile(entry)) continue;

    const full = join(dir, entry);

    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
    } else if (extname(entry).toLowerCase() === ".md") {
      out.push(full);
    }
  }

  return out;
}

export function loadContentFile(
  module: ContentModule,
  full: string,
): ContentFile {
  const raw = readFileSync(full, "utf8").replace(/^\uFEFF/, "");
  const rel = relative(contentRoot(), full).split("\\").join("/");
  const slug = rel.replace(/\.md$/i, "").split("/").slice(1);
  const match = raw.match(FRONTMATTER);

  return {
    rel: `content/${rel}`,
    slug,
    metadata: match
      ? ((load(match[1], { schema: JSON_SCHEMA }) ?? {}) as Record<
          string,
          unknown
        >)
      : {},
    body: match ? match[2].trim() : "",
    raw,
  };
}

export function loadModule(module: ContentModule): ContentFile[] {
  const root = join(contentRoot(), module);

  try {
    return walk(root)
      .map((full) => loadContentFile(module, full))
      .sort((a, b) => a.rel.localeCompare(b.rel, "pt-PT"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

/** Lista de valores a partir de `a, b, c` ou de um array YAML. */
export function toStringList(value: unknown): string[] {
  if (Array.isArray(value))
    return value
      .map(String)
      .map((v) => v.trim())
      .filter(Boolean);
  if (typeof value === "string")
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  return [];
}
