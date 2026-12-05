/**
 * Camada Zero
 *
 * Responsabilidade: Carregar e validar laboratórios a partir de content/laboratorios/.
 *
 * Dependências: node:fs/promises, node:path, js-yaml, server-only
 *
 * Utilizado por: app/laboratorios/page.tsx, app/laboratorios/[...slug]/page.tsx
 */

import 'server-only';

import fs from 'node:fs/promises';
import path from 'node:path';

import { load } from 'js-yaml';

export type LabStatus =
  | 'Rascunho'
  | 'Em revisão'
  | 'Publicado'
  | 'Necessita de atualização'
  | 'Arquivado';

export type LabDifficulty = 'Iniciação' | 'Intermédio' | 'Avançado';

export type Lab = {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: LabDifficulty;
  estimatedTime: number;
  status: LabStatus;
  tags: string[];
  relatedArticles: string[];
  relatedResources: string[];
  prerequisites: string[];
  publishedAt: string;
  updatedAt: string;
  slug: string[];
  content: string;
};

const LABS_ROOT = path.join(process.cwd(), 'content', 'laboratorios');

const VALID_DIFFICULTIES: LabDifficulty[] = ['Iniciação', 'Intermédio', 'Avançado'];

const VALID_STATUSES: LabStatus[] = [
  'Rascunho',
  'Em revisão',
  'Publicado',
  'Necessita de atualização',
  'Arquivado',
];

function parseFrontmatter(source: string) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error('O laboratório não contém frontmatter válido.');

  const metadata = (load(match[1]) ?? {}) as Record<string, unknown>;
  return { metadata, content: match[2].trim() };
}

function toStringArray(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(String).map((v) => v.trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(',').map((v) => v.trim()).filter(Boolean);
  return [];
}

function toLab(source: string, slug: string[]): Lab {
  const { metadata, content } = parseFrontmatter(source);
  const ref = slug.join('/');

  const difficulty = metadata.difficulty as LabDifficulty;
  if (!VALID_DIFFICULTIES.includes(difficulty)) {
    throw new Error(`Dificuldade inválida em ${ref}.`);
  }

  const status = (metadata.status as LabStatus) ?? 'Rascunho';
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Estado inválido em ${ref}.`);
  }

  const estimatedTime = Number.parseInt(String(metadata.estimatedTime ?? ''), 10);
  if (Number.isNaN(estimatedTime)) {
    throw new Error(`Tempo estimado inválido em ${ref}.`);
  }

  if (!metadata.id) throw new Error(`ID em falta em ${ref}.`);
  if (!metadata.title) throw new Error(`Título em falta em ${ref}.`);
  if (!metadata.description) throw new Error(`Descrição em falta em ${ref}.`);
  if (!metadata.category) throw new Error(`Categoria em falta em ${ref}.`);

  return {
    id: String(metadata.id),
    title: String(metadata.title),
    description: String(metadata.description),
    category: String(metadata.category),
    difficulty,
    estimatedTime,
    status,
    tags: toStringArray(metadata.tags),
    relatedArticles: toStringArray(metadata.relatedArticles),
    relatedResources: toStringArray(metadata.relatedResources),
    prerequisites: toStringArray(metadata.prerequisites),
    publishedAt: String(metadata.publishedAt ?? ''),
    updatedAt: String(metadata.updatedAt ?? ''),
    slug,
    content,
  };
}

async function walk(directory: string, segments: string[] = []): Promise<Lab[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const labs = await Promise.all(
    entries.map(async (entry) => {
      if (entry.name.toLowerCase() === 'readme.md') return [];
      if (entry.isDirectory()) return walk(path.join(directory, entry.name), [...segments, entry.name]);
      if (!entry.name.endsWith('.md')) return [];

      const fileSlug = entry.name.replace(/\.md$/, '');
      const slug = [...segments, fileSlug];
      const source = await fs.readFile(path.join(directory, entry.name), 'utf8');
      return [toLab(source, slug)];
    }),
  );

  return labs.flat();
}

export async function getLabs(): Promise<Lab[]> {
  try {
    const labs = await walk(LABS_ROOT);
    return labs.sort((a, b) => a.title.localeCompare(b.title, 'pt-PT'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

export async function getLab(slug: string[]): Promise<Lab | null> {
  const safeSegments = slug.filter((segment) => /^[a-z0-9-]+$/.test(segment));
  if (safeSegments.length !== slug.length) return null;

  const filePath = path.join(LABS_ROOT, ...safeSegments) + '.md';
  if (!filePath.startsWith(LABS_ROOT)) return null;

  try {
    const source = await fs.readFile(filePath, 'utf8');
    return toLab(source, safeSegments);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}