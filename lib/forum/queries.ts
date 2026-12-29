import { getPostgresDialect } from "@/lib/db/postgres";
import type { Dialect, SqlValue } from "@/lib/db/dialect";

export type ForumHomeSection = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  displayOrder: number;
  categories: ForumHomeCategory[];
};

export type ForumHomeCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  color: string | null;
  displayOrder: number;
  isStaffOnly: boolean;
  threadsCount: number;
  repliesCount: number;
  lastThread: {
    id: string;
    shortId: number | null;
    slug: string;
    title: string;
    author: string;
    createdAt: string;
  } | null;
  lastActivityAt: string | null;
};

export type ForumHomeLatestThread = {
  id: string;
  shortId: number | null;
  slug: string;
  title: string;
  prefix: string | null;
  categoryName: string;
  categorySlug: string;
  author: string;
  updatedAt: string;
};

export type ForumHomeStats = {
  totalThreads: number;
  totalReplies: number;
  totalMembers: number;
  latestMember: { handle: string; displayName: string } | null;
};

export type ForumHomeData = {
  sections: ForumHomeSection[];
  latestThreads: ForumHomeLatestThread[];
  stats: ForumHomeStats;
};

export async function getForumHomeData(): Promise<ForumHomeData> {
  const dialect = await getPostgresDialect();

  const [sectionsRes, categoriesRes, latestRes, statsRes] = await Promise.all([
    dialect.query(
      `select id, slug, title, description, display_order
         from forum_sections
         order by display_order asc`,
    ),
    dialect.query(
      `select c.id, c.section_id, c.slug, c.name, c.description, c.icon,
              c.color, c.display_order, c.is_staff_only, c.threads_count, c.replies_count,
              c.last_thread_id, c.last_activity_at,
              t.id as last_thread_id, t.short_id as last_thread_short_id,
              t.slug as last_thread_slug, t.title as last_thread_title,
              t.author as last_thread_author, t.created_at as last_thread_created
         from forum_categories c
         left join forum_threads t on t.id = c.last_thread_id
         order by c.section_id, c.display_order asc`,
    ),
    dialect.query(
      `select t.id, t.short_id, t.slug, t.title, t.prefix_id, t.updated_at,
              c.name as category_name, c.slug as category_slug,
              t.author as last_author
         from forum_threads t
         join forum_categories c on c.id = t.category_id
         order by t.updated_at desc
         limit 5`,
    ),
    dialect.query(
      `select
         (select count(*) from forum_threads) as total_threads,
         (select count(*) from forum_replies) as total_replies,
         (select count(*) from users) as total_members`,
    ),
  ]);

  const sectionsMap = new Map<string, ForumHomeSection>();
  for (const row of sectionsRes.rows) {
    sectionsMap.set(row.id as string, {
      id: row.id as string,
      slug: row.slug as string,
      title: row.title as string,
      description: (row.description as string) ?? null,
      displayOrder: Number(row.display_order ?? 0),
      categories: [],
    });
  }

  for (const row of categoriesRes.rows) {
    const section = sectionsMap.get(row.section_id as string);
    if (!section) continue;
    const lastThreadId = row.last_thread_id as string | null;
    section.categories.push({
      id: row.id as string,
      slug: row.slug as string,
      name: row.name as string,
      description: row.description as string,
      icon: row.icon as string,
      color: row.color != null ? String(row.color) : null,
      displayOrder: Number(row.display_order ?? 0),
      isStaffOnly: Boolean(row.is_staff_only),
      threadsCount: Number(row.threads_count ?? 0),
      repliesCount: Number(row.replies_count ?? 0),
      lastThread: lastThreadId
        ? {
            id: row.last_thread_id as string,
            shortId:
              row.last_thread_short_id != null
                ? Number(row.last_thread_short_id)
                : null,
            slug: row.last_thread_slug as string,
            title: row.last_thread_title as string,
            author: row.last_thread_author as string,
            createdAt: row.last_thread_created as string,
          }
        : null,
      lastActivityAt: row.last_activity_at
        ? (row.last_activity_at as string)
        : null,
    });
  }

  const latestThreads: ForumHomeLatestThread[] = latestRes.rows.map((row) => ({
    id: row.id as string,
    shortId: row.short_id != null ? Number(row.short_id) : null,
    slug: row.slug as string,
    title: row.title as string,
    prefix: row.prefix_id ? (row.prefix_id as string) : null,
    categoryName: row.category_name as string,
    categorySlug: row.category_slug as string,
    author: row.last_author as string,
    updatedAt: row.updated_at as string,
  }));

  const statsRow = statsRes.rows[0] ?? {};
  const stats: ForumHomeStats = {
    totalThreads: Number(statsRow.total_threads ?? 0),
    totalReplies: Number(statsRow.total_replies ?? 0),
    totalMembers: Number(statsRow.total_members ?? 0),
    latestMember: null,
  };

  return {
    sections: Array.from(sectionsMap.values()),
    latestThreads,
    stats,
  };
}

export type ComposerTaxonomy = {
  sections: {
    id: string;
    title: string;
    categories: {
      id: string;
      slug: string;
      name: string;
      description: string | null;
      isStaffOnly: boolean;
    }[];
  }[];
  prefixes: {
    id: string;
    slug: string;
    label: string;
    colorToken: string | null;
    isStaffOnly: boolean;
  }[];
};

type SectionRow = { id: string; title: string };
type CategoryRow = {
  id: string;
  section_id: string;
  slug: string;
  name: string;
  description: string | null;
  is_staff_only: boolean;
};
type PrefixRow = {
  id: string;
  slug: string;
  label: string;
  color_token: string | null;
  is_staff_only: boolean;
};

export async function getComposerTaxonomy(
  isStaff: boolean,
): Promise<ComposerTaxonomy> {
  const db = await getPostgresDialect();
  const secRes = await db.query(
    `select id, title, display_order from forum_sections order by display_order asc`,
  );
  const catRes = await db.query(
    `select id, section_id, slug, name, description, is_staff_only, display_order from forum_categories order by display_order asc`,
  );
  const prefRes = await db.query(
    `select id, slug, label, color_token, is_staff_only, display_order from forum_prefixes order by display_order asc`,
  );

  const sections = (secRes.rows as SectionRow[]).map((s) => ({
    id: String(s.id),
    title: String(s.title),
    categories: (catRes.rows as CategoryRow[])
      .filter((c) => String(c.section_id) === String(s.id))
      .filter((c) => isStaff || !c.is_staff_only)
      .map((c) => ({
        id: String(c.id),
        slug: String(c.slug),
        name: String(c.name),
        description: c.description ? String(c.description) : null,
        isStaffOnly: Boolean(c.is_staff_only),
      })),
  }));

  const prefixes = (prefRes.rows as PrefixRow[])
    .filter((p) => isStaff || !p.is_staff_only)
    .map((p) => ({
      id: String(p.id),
      slug: String(p.slug),
      label: String(p.label),
      colorToken: p.color_token ? String(p.color_token) : null,
      isStaffOnly: Boolean(p.is_staff_only),
    }));

  return { sections, prefixes };
}

export type CategoryThreadRow = {
  id: string;
  shortId: number | null;
  slug: string;
  title: string;
  authorName: string;
  authorId: string | null;
  authorAvatar: string | null;
  createdAt: string;
  updatedAt: string;
  repliesCount: number;
  viewsCount: number;
  prefixId: string | null;
  prefixLabel: string | null;
  prefixColorToken: string | null;
  isPinned: boolean;
  isLocked: boolean;
  resolved: boolean;
  lastAuthorName: string | null;
  lastActivityAt: string | null;
};

export type CategoryThreadsData = {
  section: { id: string; slug: string; title: string };
  category: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
  };
  threads: CategoryThreadRow[];
  total: number;
  page: number;
  pageSize: number;
  prefixes: {
    id: string;
    slug: string;
    label: string;
    colorToken: string | null;
  }[];
};

export async function getCategoryThreadsData(
  categorySlug: string,
  opts: { page?: number; prefix?: string | null; status?: string | null } = {},
): Promise<CategoryThreadsData | null> {
  const db = await getPostgresDialect();
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = 20;
  const offset = (page - 1) * pageSize;

  const catRes = await db.query(
    `select c.id, c.slug, c.name, c.description, c.section_id,
            s.id as section_id2, s.slug as section_slug, s.title as section_title
       from forum_categories c
       join forum_sections s on s.id = c.section_id
      where c.slug = $1
      limit 1`,
    [categorySlug],
  );
  const cat = catRes.rows[0];
  if (!cat) return null;

  const prefixesRes = await db.query(
    `select id, slug, label, color_token from forum_prefixes order by display_order asc`,
  );
  type CategoryPrefixRow = {
    id: string;
    slug: string;
    label: string;
    color_token: string | null;
  };
  type CategoryThreadDbRow = {
    id: string;
    short_id: string | number | null;
    slug: string;
    title: string;
    author: string;
    author_id: string | null;
    author_avatar: string | null;
    created_at: string;
    updated_at: string;
    views_count: number;
    replies_count: number;
    last_author_name: string | null;
    prefix_id: string | null;
    is_pinned: boolean;
    is_locked: boolean;
    resolved: boolean;
    prefix_label: string | null;
    prefix_color: string | null;
  };

  const prefixes = (prefixesRes.rows as CategoryPrefixRow[]).map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    label: String(r.label),
    colorToken: r.color_token ? String(r.color_token) : null,
  }));

  const where: string[] = ["t.category_id = $1"];
  const params: SqlValue[] = [String(cat.id)];
  if (opts.prefix) {
    where.push(`t.prefix_id = $${params.length + 1}`);
    params.push(opts.prefix);
  }
  if (opts.status === "resolved") where.push("t.resolved = true");
  if (opts.status === "unsolved") where.push("t.resolved = false");

  const countRes = await db.query(
    `select count(*)::int as c from forum_threads t where ${where.join(" and ")}`,
    params,
  );
  const total = Number(countRes.rows[0]?.c ?? 0);

  const dataParams: SqlValue[] = [...params, pageSize, offset];
  const rows = await db.query(
    `select t.id, t.short_id, t.slug, t.title, t.author, t.author_id,
              t.created_at, t.updated_at,
              (select count(*)::int from forum_replies r where r.thread_id = t.id) as replies_count,
              t.views_count,
              (select r2.author from forum_replies r2 where r2.thread_id = t.id order by r2.created_at desc limit 1) as last_author_name,
              t.prefix_id, t.is_pinned, t.is_locked, t.resolved,
              p.label as prefix_label, p.color_token as prefix_color,
              u.avatar_url as author_avatar
         from forum_threads t
         left join forum_prefixes p on p.id = t.prefix_id
         left join users u on u.id = t.author_id
         where ${where.join(" and ")}
         order by t.is_pinned desc, t.updated_at desc
         limit $${params.length + 1} offset $${params.length + 2}`,
    dataParams,
  );

  const threads: CategoryThreadRow[] = (rows.rows as CategoryThreadDbRow[]).map(
    (r) => ({
      id: String(r.id),
      shortId: r.short_id != null ? Number(r.short_id) : null,
      slug: String(r.slug),
      title: String(r.title),
      authorName: String(r.author),
      authorId: r.author_id ? String(r.author_id) : null,
      authorAvatar: r.author_avatar ? String(r.author_avatar) : null,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      repliesCount: Number(r.replies_count ?? 0),
      viewsCount: Number(r.views_count ?? 0),
      prefixId: r.prefix_id ? String(r.prefix_id) : null,
      prefixLabel: r.prefix_label ? String(r.prefix_label) : null,
      prefixColorToken: r.prefix_color ? String(r.prefix_color) : null,
      isPinned: Boolean(r.is_pinned),
      isLocked: Boolean(r.is_locked),
      resolved: Boolean(r.resolved),
      lastAuthorName: r.last_author_name ? String(r.last_author_name) : null,
      lastActivityAt: String(r.updated_at),
    }),
  );

  return {
    section: {
      id: String(cat.section_id2),
      slug: String(cat.section_slug),
      title: String(cat.section_title),
    },
    category: {
      id: String(cat.id),
      slug: String(cat.slug),
      name: String(cat.name),
      description: cat.description ? String(cat.description) : null,
    },
    threads,
    total,
    page,
    pageSize,
    prefixes,
  };
}

export type ForumSearchOptions = {
  category?: string | null;
  prefix?: string | null;
  resolvedOnly?: boolean;
  page?: number;
  pageSize?: number;
};

export type ForumSearchResults = {
  threads: CategoryThreadRow[];
  total: number;
  page: number;
  pageSize: number;
};

type SearchableReply = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
};

type SearchableThread = {
  id: string;
  slug: string;
  shortId?: number | string | null;
  title: string;
  body: string;
  author: string;
  authorId?: string | null;
  category: string;
  resolved: boolean;
  pinned?: boolean;
  locked?: boolean;
  prefixId?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  replies: SearchableReply[];
};

const SEARCH_PAGE_SIZE = 20;

const PREFIX_LABELS: Record<string, string> = {
  duvida: "Dúvida",
  discussao: "Discussão",
  guia: "Guia / Tutorial",
  recurso: "Recurso / Ferramenta",
  projeto: "Projeto",
  bug: "Bug",
  anuncio: "Anúncio",
};

function toCategoryThreadRow(t: SearchableThread): CategoryThreadRow {
  const lastReply = t.replies[t.replies.length - 1];
  return {
    id: t.id,
    shortId: t.shortId != null ? Number(t.shortId) : null,
    slug: t.slug,
    title: t.title,
    authorName: t.author,
    authorId: t.authorId ?? null,
    authorAvatar: null,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt ?? t.createdAt,
    repliesCount: t.replies.length,
    viewsCount: 0,
    prefixId: t.prefixId ?? null,
    prefixLabel: t.prefixId ? (PREFIX_LABELS[t.prefixId] ?? null) : null,
    prefixColorToken: null,
    isPinned: Boolean(t.pinned),
    isLocked: Boolean(t.locked),
    resolved: Boolean(t.resolved),
    lastAuthorName: lastReply?.author ?? null,
    lastActivityAt: lastReply?.createdAt ?? t.updatedAt ?? t.createdAt,
  };
}

export function applySearchFilter(
  threads: SearchableThread[],
  q: string,
  opts: {
    category?: string | null;
    prefix?: string | null;
    resolvedOnly?: boolean;
  } = {},
): SearchableThread[] {
  const needle = q.trim().toLocaleLowerCase("pt-PT");
  if (!needle) return [];
  return threads
    .filter((t) => {
      if (opts.category && t.category !== opts.category) return false;
      if (opts.prefix && t.prefixId !== opts.prefix) return false;
      if (opts.resolvedOnly && !t.resolved) return false;
      return true;
    })
    .map((t) => {
      const title = t.title.toLocaleLowerCase("pt-PT");
      const body = t.body.toLocaleLowerCase("pt-PT");
      const replies = t.replies.map((r) => r.body.toLocaleLowerCase("pt-PT"));
      const titleHit = title.includes(needle);
      const bodyHit =
        body.includes(needle) || replies.some((r) => r.includes(needle));
      return { t, score: (titleHit ? 2 : 0) + (bodyHit ? 1 : 0) };
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) => b.score - a.score || b.t.createdAt.localeCompare(a.t.createdAt),
    )
    .map((entry) => entry.t);
}

type SearchSqlRow = {
  id: string;
  short_id: string | number | null;
  slug: string;
  title: string;
  author: string;
  author_id: string | null;
  created_at: string;
  updated_at: string;
  views_count: number;
  last_author_name: string | null;
  replies_count: number;
  prefix_id: string | null;
  is_pinned: boolean;
  is_locked: boolean;
  resolved: boolean;
  prefix_label: string | null;
  prefix_color: string | null;
  author_avatar: string | null;
};

function mapSearchRow(row: SearchSqlRow): CategoryThreadRow {
  return {
    id: String(row.id),
    shortId: row.short_id != null ? Number(row.short_id) : null,
    slug: String(row.slug),
    title: String(row.title),
    authorName: String(row.author),
    authorId: row.author_id ? String(row.author_id) : null,
    authorAvatar: row.author_avatar ? String(row.author_avatar) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    repliesCount: Number(row.replies_count ?? 0),
    viewsCount: Number(row.views_count ?? 0),
    prefixId: row.prefix_id ? String(row.prefix_id) : null,
    prefixLabel: row.prefix_label ? String(row.prefix_label) : null,
    prefixColorToken: row.prefix_color ? String(row.prefix_color) : null,
    isPinned: Boolean(row.is_pinned),
    isLocked: Boolean(row.is_locked),
    resolved: Boolean(row.resolved),
    lastAuthorName: row.last_author_name ? String(row.last_author_name) : null,
    lastActivityAt: String(row.updated_at),
  };
}

const SEARCH_FROM =
  "forum_threads t" +
  " left join forum_prefixes p on p.id = t.prefix_id" +
  " left join users u on u.id = t.author_id" +
  " cross join (select websearch_to_tsquery('portuguese', $1) as tsv) q";

const SEARCH_MATCH =
  "(to_tsvector('portuguese', coalesce(t.title, '') || ' ' || coalesce(t.body, '')) @@ q.tsv" +
  " or exists (select 1 from forum_replies r" +
  " where r.thread_id = t.id and to_tsvector('portuguese', coalesce(r.body, '')) @@ q.tsv))";

const SEARCH_RANK =
  "greatest(" +
  "ts_rank(setweight(to_tsvector('portuguese', coalesce(t.title, '')), 'A')" +
  " || setweight(to_tsvector('portuguese', coalesce(t.body, '')), 'B'), q.tsv)," +
  "coalesce((select max(ts_rank(setweight(to_tsvector('portuguese', coalesce(r.body, '')), 'B'), q.tsv))" +
  " from forum_replies r where r.thread_id = t.id), 0)" +
  ")";

async function searchForumThreadsSql(
  db: Dialect,
  q: string,
  opts: ForumSearchOptions,
  page: number,
  pageSize: number,
): Promise<ForumSearchResults> {
  const offset = (page - 1) * pageSize;

  let categoryId: string | null = null;
  if (opts.category) {
    const catRes = await db.query(
      `select id from forum_categories where slug = $1 limit 1`,
      [opts.category],
    );
    const row = catRes.rows[0];
    if (!row) return { threads: [], total: 0, page, pageSize };
    categoryId = String(row.id);
  }

  const filters: string[] = [];
  const params: SqlValue[] = [q];
  if (categoryId) {
    params.push(categoryId);
    filters.push(`t.category_id = $${params.length}`);
  }
  if (opts.prefix) {
    params.push(opts.prefix);
    filters.push(`t.prefix_id = $${params.length}`);
  }
  if (opts.resolvedOnly) filters.push("t.resolved = true");
  const filterSql = filters.length > 0 ? ` and ${filters.join(" and ")}` : "";
  const whereClause = `${SEARCH_MATCH}${filterSql}`;

  const countRes = await db.query(
    `select count(*)::int as c from ${SEARCH_FROM} where ${whereClause}`,
    params,
  );
  const total = Number(countRes.rows[0]?.c ?? 0);
  if (total === 0) return { threads: [], total: 0, page, pageSize };

  const pageParams: SqlValue[] = [...params, pageSize, offset];
  const rows = await db.query(
    `select t.id, t.short_id, t.slug, t.title, t.author, t.author_id,
              t.created_at, t.updated_at,
              (select count(*)::int from forum_replies r where r.thread_id = t.id) as replies_count,
              t.views_count,
              (select r2.author from forum_replies r2 where r2.thread_id = t.id order by r2.created_at desc limit 1) as last_author_name,
              t.prefix_id, t.is_pinned, t.is_locked, t.resolved,
              p.label as prefix_label, p.color_token as prefix_color,
              u.avatar_url as author_avatar,
              ${SEARCH_RANK} as rank
       from ${SEARCH_FROM}
      where ${whereClause}
      order by rank desc, t.updated_at desc
      limit $${params.length + 1} offset $${params.length + 2}`,
    pageParams,
  );

  const threads = (rows.rows as SearchSqlRow[]).map(mapSearchRow);
  return { threads, total, page, pageSize };
}

async function searchForumThreadsMemory(
  q: string,
  opts: ForumSearchOptions,
  page: number,
  pageSize: number,
): Promise<ForumSearchResults> {
  const { listForumThreads } = await import("./store");
  const all = (await listForumThreads({})) as unknown as SearchableThread[];
  const filtered = applySearchFilter(all, q, opts);
  const total = filtered.length;
  const threads = filtered
    .slice((page - 1) * pageSize, page * pageSize)
    .map(toCategoryThreadRow);
  return { threads, total, page, pageSize };
}

export async function searchForumThreads(
  q: string,
  opts: ForumSearchOptions = {},
  dialect?: Dialect,
): Promise<ForumSearchResults> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.max(1, opts.pageSize ?? SEARCH_PAGE_SIZE);
  const query = (q ?? "").trim();
  if (!query) return { threads: [], total: 0, page, pageSize };

  const db = dialect ?? (await getPostgresDialect());
  if (db.kind === "memory") {
    return searchForumThreadsMemory(query, opts, page, pageSize);
  }
  return searchForumThreadsSql(db, query, opts, page, pageSize);
}
