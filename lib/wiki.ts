import 'server-only';

import fs from 'node:fs/promises';
import path from 'node:path';

export type WikiArticle = {
  title: string;
  description: string;
  category: string;
  difficulty: 'Iniciação' | 'Intermédio' | 'Avançado';
  tags: string[];
  publishedAt: string;
  updatedAt: string;
  slug: string[];
  content: string;
};

const WIKI_ROOT = path.join(process.cwd(), 'content', 'wiki');

function parseFrontmatter(source: string) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error('O artigo não contém frontmatter válido.');

  const metadata = Object.fromEntries(
    match[1]
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf(':');
        if (separator < 0) throw new Error(`Metadado inválido: ${line}`);
        return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
      }),
  );

  return { metadata, content: match[2].trim() };
}

function toArticle(source: string, slug: string[]): WikiArticle {
  const { metadata, content } = parseFrontmatter(source);
  const difficulty = metadata.difficulty as WikiArticle['difficulty'];

  if (!['Iniciação', 'Intermédio', 'Avançado'].includes(difficulty)) {
    throw new Error(`Dificuldade inválida no artigo ${slug.join('/')}.`);
  }

  return {
    title: metadata.title,
    description: metadata.description,
    category: metadata.category,
    difficulty,
    tags: metadata.tags?.split(',').map((tag) => tag.trim()).filter(Boolean) ?? [],
    publishedAt: metadata.publishedAt,
    updatedAt: metadata.updatedAt,
    slug,
    content,
  };
}

async function walk(directory: string, segments: string[] = []): Promise<WikiArticle[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const articles = await Promise.all(
    entries.map(async (entry) => {
      if (entry.name.toLowerCase() === 'readme.md') return [];
      if (entry.isDirectory()) return walk(path.join(directory, entry.name), [...segments, entry.name]);
      if (!entry.name.endsWith('.md')) return [];

      const fileSlug = entry.name.replace(/\.md$/, '');
      const slug = [...segments, fileSlug];
      const source = await fs.readFile(path.join(directory, entry.name), 'utf8');
      return [toArticle(source, slug)];
    }),
  );

  return articles.flat();
}

export async function getWikiArticles() {
  try {
    const articles = await walk(WIKI_ROOT);
    return articles.sort((a, b) => a.title.localeCompare(b.title, 'pt-PT'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

export async function getWikiArticle(slug: string[]) {
  const safeSegments = slug.filter((segment) => /^[a-z0-9-]+$/.test(segment));
  if (safeSegments.length !== slug.length) return null;

  const filePath = path.join(WIKI_ROOT, ...safeSegments) + '.md';
  if (!filePath.startsWith(WIKI_ROOT)) return null;

  try {
    const source = await fs.readFile(filePath, 'utf8');
    return toArticle(source, safeSegments);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}
