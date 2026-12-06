/**
 * Camada Zero
 *
 * Módulo: Wiki
 *
 * Responsabilidade:
 * - Ler artigos Markdown de content/wiki;
 * - Validar o frontmatter;
 * - Disponibilizar artigos e relações ao App Router;
 * - Proteger a resolução de caminhos.
 *
 * Utilizado por:
 * - app/wiki/page.tsx
 * - app/wiki/[...slug]/page.tsx
 * - lib/content-index.ts
 * - lib/relationships.ts
 *
 * Regras:
 * - Um artigo por ficheiro Markdown;
 * - README e TEMPLATE não são artigos;
 * - IDs publicados não devem ser alterados;
 * - Listas no frontmatter usam valores separados por vírgulas.
 */

import 'server-only';

import fs from 'node:fs/promises';
import path from 'node:path';

export type ContentDifficulty =
  | 'Iniciação'
  | 'Intermédio'
  | 'Avançado';

export type WikiArticle = {
  /**
   * Identificador estável do conteúdo.
   *
   * Exemplo:
   * article-linux-introducao
   */
  id: string;

  title: string;
  description: string;
  category: string;
  difficulty: ContentDifficulty;
  tags: string[];

  /**
   * IDs ou slugs de recursos relacionados.
   *
   * Durante a transição, o sistema aceita valores como:
   * virtualbox
   * ubuntu
   * resource-virtualbox
   */
  relatedResources: string[];

  /**
   * IDs ou slugs de laboratórios relacionados.
   */
  relatedLabs: string[];

  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  slug: string[];
  content: string;
  sourcePath: string;
};

type FrontmatterMetadata = Record<string, string>;

const WIKI_ROOT = path.join(
  process.cwd(),
  'content',
  'wiki',
);

const VALID_DIFFICULTIES: ContentDifficulty[] = [
  'Iniciação',
  'Intermédio',
  'Avançado',
];

function parseList(value: string | undefined): string[] {
  if (!value?.trim()) {
    return [];
  }

  return [
    ...new Set(
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

function parseBoolean(
  value: string | undefined,
  defaultValue = false,
): boolean {
  if (value === undefined || value === '') {
    return defaultValue;
  }

  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  throw new Error(
    `Valor booleano inválido: “${value}”. Use true ou false.`,
  );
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
      `Falta o metadado obrigatório “${field}” no artigo “${sourcePath}”.`,
    );
  }

  return value;
}

function parseFrontmatter(
  source: string,
  sourcePath: string,
): {
  metadata: FrontmatterMetadata;
  content: string;
} {
  /*
   * Remove o BOM UTF-8, caso exista.
   */
  const cleanSource = source.replace(/^\uFEFF/, '');

  const match = cleanSource.match(
    /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/,
  );

  if (!match) {
    throw new Error(
      `O artigo “${sourcePath}” não contém frontmatter válido.`,
    );
  }

  const metadata = Object.fromEntries(
    match[1]
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf(':');

        if (separator < 0) {
          throw new Error(
            `Metadado inválido no artigo “${sourcePath}”: ${line}`,
          );
        }

        const key = line
          .slice(0, separator)
          .trim();

        const value = line
          .slice(separator + 1)
          .trim();

        if (!key) {
          throw new Error(
            `Chave de metadado vazia no artigo “${sourcePath}”.`,
          );
        }

        return [key, value];
      }),
  );

  const content = match[2].trim();

  if (!content) {
    throw new Error(
      `O artigo “${sourcePath}” não possui conteúdo.`,
    );
  }

  return {
    metadata,
    content,
  };
}

function toArticle(
  source: string,
  slug: string[],
): WikiArticle {
  const sourcePath = `${slug.join('/')}.md`;

  const {
    metadata,
    content,
  } = parseFrontmatter(
    source,
    sourcePath,
  );

  const title = required(
    metadata,
    'title',
    sourcePath,
  );

  const description = required(
    metadata,
    'description',
    sourcePath,
  );

  const category = required(
    metadata,
    'category',
    sourcePath,
  );

  const difficulty = required(
    metadata,
    'difficulty',
    sourcePath,
  ) as ContentDifficulty;

  const publishedAt = required(
    metadata,
    'publishedAt',
    sourcePath,
  );

  const updatedAt = required(
    metadata,
    'updatedAt',
    sourcePath,
  );

  if (!VALID_DIFFICULTIES.includes(difficulty)) {
    throw new Error(
      `Dificuldade inválida no artigo “${sourcePath}”: “${difficulty}”.`,
    );
  }

  if (!isValidDate(publishedAt)) {
    throw new Error(
      `Data publishedAt inválida no artigo “${sourcePath}”: “${publishedAt}”.`,
    );
  }

  if (!isValidDate(updatedAt)) {
    throw new Error(
      `Data updatedAt inválida no artigo “${sourcePath}”: “${updatedAt}”.`,
    );
  }

  if (
    Date.parse(`${updatedAt}T00:00:00Z`)
    <
    Date.parse(`${publishedAt}T00:00:00Z`)
  ) {
    throw new Error(
      `updatedAt não pode ser anterior a publishedAt no artigo “${sourcePath}”.`,
    );
  }

  /*
   * Compatibilidade com os artigos atuais:
   *
   * Se o artigo ainda não tiver id no frontmatter,
   * é criado temporariamente a partir do slug.
   *
   * Os artigos devem ser atualizados gradualmente para
   * incluírem um ID explícito e estável.
   */
  const id =
    metadata.id?.trim()
    || `article-${slug.join('-')}`;

  if (!/^article-[a-z0-9-]+$/.test(id)) {
    throw new Error(
      `ID inválido no artigo “${sourcePath}”: “${id}”. `
      + 'Use o formato article-nome-do-artigo.',
    );
  }

  return {
    id,
    title,
    description,
    category,
    difficulty,
    tags: parseList(metadata.tags),
    relatedResources: parseList(
      metadata.relatedResources,
    ),
    relatedLabs: parseList(
      metadata.relatedLabs,
    ),
    featured: parseBoolean(
      metadata.featured,
      false,
    ),
    publishedAt,
    updatedAt,
    slug,
    content,
    sourcePath,
  };
}

function shouldIgnoreFile(fileName: string): boolean {
  const lowerName = fileName.toLowerCase();

  return (
    lowerName === 'readme.md'
    || lowerName.startsWith('template-')
    || lowerName.startsWith('_')
  );
}

async function walk(
  directory: string,
  segments: string[] = [],
): Promise<WikiArticle[]> {
  const entries = await fs.readdir(
    directory,
    {
      withFileTypes: true,
    },
  );

  const articles = await Promise.all(
    entries.map(async (entry) => {
      if (shouldIgnoreFile(entry.name)) {
        return [];
      }

      if (entry.isDirectory()) {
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
        !entry.isFile()
        || !entry.name
          .toLowerCase()
          .endsWith('.md')
      ) {
        return [];
      }

      const fileSlug = entry.name.replace(
        /\.md$/i,
        '',
      );

      const slug = [
        ...segments,
        fileSlug,
      ];

      const fullPath = path.join(
        directory,
        entry.name,
      );

      const source = await fs.readFile(
        fullPath,
        'utf8',
      );

      return [
        toArticle(
          source,
          slug,
        ),
      ];
    }),
  );

  return articles.flat();
}

function assertUniqueArticleIds(
  articles: WikiArticle[],
): void {
  const ids = new Map<string, string>();

  for (const article of articles) {
    const previousPath = ids.get(
      article.id,
    );

    if (previousPath) {
      throw new Error(
        `ID de artigo duplicado: “${article.id}”. `
        + `Encontrado em “${previousPath}” e “${article.sourcePath}”.`,
      );
    }

    ids.set(
      article.id,
      article.sourcePath,
    );
  }
}

export async function getWikiArticles(): Promise<
  WikiArticle[]
> {
  try {
    const articles = await walk(
      WIKI_ROOT,
    );

    assertUniqueArticleIds(
      articles,
    );

    return articles.sort(
      (first, second) =>
        first.title.localeCompare(
          second.title,
          'pt-PT',
        ),
    );
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code
      === 'ENOENT'
    ) {
      return [];
    }

    throw error;
  }
}

export async function getWikiArticle(
  slug: string[],
): Promise<WikiArticle | null> {
  if (
    slug.length === 0
    || slug.some(
      (segment) =>
        !/^[a-z0-9-]+$/.test(
          segment,
        ),
    )
  ) {
    return null;
  }

  const filePath = path.resolve(
    WIKI_ROOT,
    ...slug,
  ) + '.md';

  const relativePath = path.relative(
    WIKI_ROOT,
    filePath,
  );

  /*
   * Impede path traversal e caminhos fora de content/wiki.
   */
  if (
    relativePath.startsWith('..')
    || path.isAbsolute(relativePath)
  ) {
    return null;
  }

  try {
    const source = await fs.readFile(
      filePath,
      'utf8',
    );

    return toArticle(
      source,
      slug,
    );
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code
      === 'ENOENT'
    ) {
      return null;
    }

    throw error;
  }
}

export async function getWikiArticleById(
  id: string,
): Promise<WikiArticle | null> {
  if (!/^article-[a-z0-9-]+$/.test(id)) {
    return null;
  }

  const articles = await getWikiArticles();

  return (
    articles.find(
      (article) =>
        article.id === id,
    )
    ?? null
  );
}