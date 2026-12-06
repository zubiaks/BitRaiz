/**
 * Camada Zero
 *
 * Responsabilidade:
 * Carregar, validar e disponibilizar laboratórios
 * armazenados em content/laboratorios/.
 *
 * Dependências:
 * - node:fs/promises
 * - node:path
 * - js-yaml
 * - server-only
 *
 * Utilizado por:
 * - app/laboratorios/page.tsx
 * - app/laboratorios/[...slug]/page.tsx
 * - lib/content-index.ts
 * - lib/relationships.ts
 *
 * Regras:
 * - IDs únicos
 * - Frontmatter obrigatório
 * - Datas válidas
 * - Template ignorado
 * - README ignorado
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

export type LabDifficulty =
  | 'Iniciação'
  | 'Intermédio'
  | 'Avançado';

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

  slug: string[];

  content: string;

  sourcePath: string;
};

const LABS_ROOT = path.join(
  process.cwd(),
  'content',
  'laboratorios',
);

const VALID_DIFFICULTIES: LabDifficulty[] = [
  'Iniciação',
  'Intermédio',
  'Avançado',
];

const VALID_STATUSES: LabStatus[] = [
  'Rascunho',
  'Em revisão',
  'Publicado',
  'Necessita de atualização',
  'Arquivado',
];

function parseFrontmatter(
  source: string,
  sourcePath: string,
) {
  const cleanSource = source.replace(
    /^\uFEFF/,
    '',
  );

  const match = cleanSource.match(
    /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/,
  );

  if (!match) {
    throw new Error(
      `O laboratório "${sourcePath}" não contém frontmatter válido.`,
    );
  }

  const metadata =
    (load(match[1]) ?? {}) as Record<
      string,
      unknown
    >;

  return {
    metadata,
    content: match[2].trim(),
  };
}

function toStringArray(
  value: unknown,
): string[] {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value
      .map(String)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function isValidDate(
  value: unknown,
): boolean {
  if (
    !value ||
    typeof value !== 'string'
  ) {
    return false;
  }

  return !Number.isNaN(
    Date.parse(value),
  );
}

function shouldIgnoreFile(
  fileName: string,
) {
  const lower =
    fileName.toLowerCase();

  return (
    lower === 'readme.md'
    || lower.startsWith('template-')
    || lower.startsWith('_')
  );
}

function required(
  metadata: Record<
    string,
    unknown
  >,
  field: string,
  sourcePath: string,
) {
  const value = metadata[field];

  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ''
  ) {
    throw new Error(
      `Falta o metadado obrigatório "${field}" no laboratório "${sourcePath}".`,
    );
  }

  return value;
}

function toLab(
  source: string,
  slug: string[],
): Lab {
  const sourcePath =
    `${slug.join('/')}.md`;

  const {
    metadata,
    content,
  } = parseFrontmatter(
    source,
    sourcePath,
  );

  const difficulty =
    required(
      metadata,
      'difficulty',
      sourcePath,
    ) as LabDifficulty;

  if (
    !VALID_DIFFICULTIES.includes(
      difficulty,
    )
  ) {
    throw new Error(
      `Dificuldade inválida em ${sourcePath}.`,
    );
  }

  const status =
    (metadata.status as LabStatus)
    ?? 'Rascunho';

  if (
    !VALID_STATUSES.includes(
      status,
    )
  ) {
    throw new Error(
      `Estado inválido em ${sourcePath}.`,
    );
  }

  const estimatedTime =
    Number.parseInt(
      String(
        required(
          metadata,
          'estimatedTime',
          sourcePath,
        ),
      ),
      10,
    );

  if (
    Number.isNaN(
      estimatedTime,
    )
  ) {
    throw new Error(
      `Tempo estimado inválido em ${sourcePath}.`,
    );
  }

  const publishedAt =
    String(
      required(
        metadata,
        'publishedAt',
        sourcePath,
      ),
    );

  const updatedAt =
    String(
      required(
        metadata,
        'updatedAt',
        sourcePath,
      ),
    );

  if (
    !isValidDate(
      publishedAt,
    )
  ) {
    throw new Error(
      `publishedAt inválido em ${sourcePath}.`,
    );
  }

  if (
    !isValidDate(
      updatedAt,
    )
  ) {
    throw new Error(
      `updatedAt inválido em ${sourcePath}.`,
    );
  }

  return {
    id: String(
      required(
        metadata,
        'id',
        sourcePath,
      ),
    ),

    title: String(
      required(
        metadata,
        'title',
        sourcePath,
      ),
    ),

    description: String(
      required(
        metadata,
        'description',
        sourcePath,
      ),
    ),

    category: String(
      required(
        metadata,
        'category',
        sourcePath,
      ),
    ),

    difficulty,

    estimatedTime,

    status,

    featured:
      metadata.featured === true,

    tags: toStringArray(
      metadata.tags,
    ),

    relatedArticles:
      toStringArray(
        metadata.relatedArticles,
      ),

    relatedResources:
      toStringArray(
        metadata.relatedResources,
      ),

    prerequisites:
      toStringArray(
        metadata.prerequisites,
      ),

    nextLab:
      toStringArray(
        metadata.nextLab,
      ),

    publishedAt,

    updatedAt,

    slug,

    content,

    sourcePath,
  };
}

function validateUniqueIds(
  labs: Lab[],
) {
  const ids =
    new Map<string, string>();

  for (const lab of labs) {
    const existing =
      ids.get(lab.id);

    if (existing) {
      throw new Error(
        `ID duplicado "${lab.id}" encontrado em "${existing}" e "${lab.sourcePath}".`,
      );
    }

    ids.set(
      lab.id,
      lab.sourcePath,
    );
  }
}

async function walk(
  directory: string,
  segments: string[] = [],
): Promise<Lab[]> {
  const entries =
    await fs.readdir(
      directory,
      {
        withFileTypes: true,
      },
    );

  const labs =
    await Promise.all(
      entries.map(
        async (entry) => {
          if (
            shouldIgnoreFile(
              entry.name,
            )
          ) {
            return [];
          }

          if (
            entry.isDirectory()
          ) {
            return walk(
              path.join(
                directory,
                entry.name,
              ),
              [
                ...segments,
                entry.name,
              ],
            );
          }

          if (
            !entry.name.endsWith(
              '.md',
            )
          ) {
            return [];
          }

          const fileSlug =
            entry.name.replace(
              /\.md$/i,
              '',
            );

          const slug = [
            ...segments,
            fileSlug,
          ];

          const source =
            await fs.readFile(
              path.join(
                directory,
                entry.name,
              ),
              'utf8',
            );

          return [
            toLab(
              source,
              slug,
            ),
          ];
        },
      ),
    );

  return labs.flat();
}

export async function getLabs(): Promise<
  Lab[]
> {
  try {
    const labs =
      await walk(
        LABS_ROOT,
      );

    validateUniqueIds(
      labs,
    );

    return labs.sort(
      (
        first,
        second,
      ) =>
        first.title.localeCompare(
          second.title,
          'pt-PT',
        ),
    );
  } catch (error) {
    if (
      (
        error as NodeJS.ErrnoException
      ).code === 'ENOENT'
    ) {
      return [];
    }

    throw error;
  }
}

export async function getLab(
  slug: string[],
): Promise<Lab | null> {
  const safeSegments =
    slug.filter(
      (segment) =>
        /^[a-z0-9-]+$/.test(
          segment,
        ),
    );

  if (
    safeSegments.length !==
    slug.length
  ) {
    return null;
  }

  const filePath =
    path.resolve(
      LABS_ROOT,
      ...safeSegments,
    ) + '.md';

  const relativePath =
    path.relative(
      LABS_ROOT,
      filePath,
    );

  if (
    relativePath.startsWith(
      '..',
    ) ||
    path.isAbsolute(
      relativePath,
    )
  ) {
    return null;
  }

  try {
    const source =
      await fs.readFile(
        filePath,
        'utf8',
      );

    return toLab(
      source,
      safeSegments,
    );
  } catch (error) {
    if (
      (
        error as NodeJS.ErrnoException
      ).code === 'ENOENT'
    ) {
      return null;
    }

    throw error;
  }
}

export async function getLabById(
  id: string,
): Promise<Lab | null> {
  const labs =
    await getLabs();

  return (
    labs.find(
      (lab) =>
        lab.id === id,
    ) ?? null
  );
}