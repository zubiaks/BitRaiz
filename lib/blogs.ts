/**
 * BitRaiz
 *
 * Módulo: Blogs (/blogs).
 *
 * Responsabilidade:
 * - Ler artigos editoriais de content/blogs;
 * - Validar o frontmatter;
 * - Disponibilizar artigos ao App Router.
 *
 * Utilizado por:
 * - app/blogs/page.tsx
 * - app/blogs/[...slug]/page.tsx
 *
 * Regras:
 * - Um artigo por ficheiro Markdown;
 * - IDs publicados não devem ser alterados;
 * - Slugs únicos dentro da área "blog".
 */

import "server-only";

import path from "node:path";

import { createEditorialLoader, type BlogEntry } from "@/lib/editorial";

const BLOGS_ROOT = path.join(process.cwd(), "content", "blogs");

const { getAll: getBlogs, getBySlug: getBlog } =
  createEditorialLoader<BlogEntry>(BLOGS_ROOT, "blog");

export type { BlogEntry };

export { getBlogs, getBlog };
