/**
 * BitRaiz
 *
 * Responsabilidade: agregar automaticamente os conteúdos carregados pelos
 * módulos de domínio no formato `SearchableItem` para a pesquisa global.
 *
 * Dependências: lib/wiki, lib/resources, lib/labs, lib/projects,
 * lib/community, lib/contributions, lib/forum, lib/forum/types, lib/search.
 */

import { getAcceptedContributions } from "@/lib/community";
import type { PublicContribution } from "@/lib/contributions";
import { typeLabel } from "@/lib/contributions";
import { getForumSearchItems } from "@/lib/forum";
import { FORUM_CATEGORY_LABELS, type ForumThread } from "@/lib/forum/types";
import { getLabs } from "@/lib/labs";
import { getProjects } from "@/lib/projects";
import { getResources } from "@/lib/resources";
import type { SearchableItem } from "@/lib/search";
import { getWikiArticles } from "@/lib/wiki";

export type SearchIndexExtras = {
  contributions?: readonly SearchableItem[];
  forum?: readonly SearchableItem[];
};

function stripMarkdown(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function joinSlugPath(basePath: string, slug: readonly string[]): string {
  if (slug.length === 0) return basePath;
  return `${basePath}/${slug.map((segment) => encodeURIComponent(segment)).join("/")}`;
}

function uniqueTags(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of values) {
    const tag = raw.trim();
    if (!tag) continue;

    const key = tag.toLocaleLowerCase("pt-PT");
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(tag);
  }

  return result;
}

function mapContributionItem(item: PublicContribution): SearchableItem {
  const label = typeLabel(item.type);

  return {
    id: `contribution:${item.id}`,
    kind: "contribution",
    title: item.title,
    summary: "",
    href: `/contribuir/mural#${encodeURIComponent(item.id)}`,
    tags: uniqueTags([label, item.type]),
    meta: `${label} · ${item.createdAt.slice(0, 10)}`,
    searchText: item.author ?? "",
  };
}

export function mapForumThreadToSearchItem(
  thread: ForumThread,
): SearchableItem {
  const categoryLabel = FORUM_CATEGORY_LABELS[thread.category];
  const repliesText = thread.replies.map((reply) => reply.body).join(" ");

  return {
    id: `forum:${thread.id}`,
    kind: "forum",
    title: thread.title,
    summary: thread.body,
    href: `/forum/${encodeURIComponent(thread.slug)}`,
    tags: uniqueTags([
      categoryLabel,
      thread.category,
      ...(thread.tags ?? []),
      thread.resolved ? "resolvido" : "aberto",
    ]),
    meta: `${categoryLabel} · ${thread.createdAt.slice(0, 10)}`,
    searchText: [thread.author, thread.labHref ?? "", repliesText]
      .join(" ")
      .trim(),
  };
}

async function safeLoad<T>(
  loader: () => Promise<T[]>,
  label: string,
): Promise<T[]> {
  try {
    return await loader();
  } catch (error) {
    console.error(`[search-index] Falha ao carregar ${label}:`, error);
    return [];
  }
}

/**
 * Constrói o índice global a partir das fontes reais da plataforma e,
 * opcionalmente, de entradas externas (ex.: fórum ou overrides de teste).
 */
export async function buildSearchIndex(
  extras: SearchIndexExtras = {},
): Promise<SearchableItem[]> {
  const [
    articles,
    resources,
    labs,
    projects,
    acceptedContributions,
    forumItems,
  ] = await Promise.all([
    safeLoad(getWikiArticles, "wiki"),
    safeLoad(getResources, "resources"),
    safeLoad(getLabs, "labs"),
    safeLoad(getProjects, "projects"),
    safeLoad(getAcceptedContributions, "contributions"),
    safeLoad(getForumSearchItems, "forum"),
  ]);

  const wikiItems: SearchableItem[] = articles.map((article) => ({
    id: `wiki:${article.id}`,
    kind: "wiki",
    title: article.title,
    summary: article.description,
    href: joinSlugPath("/wiki", article.slug),
    tags: uniqueTags(article.tags),
    meta: `${article.category} · ${article.difficulty}`,
    searchText: article.relatedArticles.join(" "),
  }));

  const resourceItems: SearchableItem[] = resources.map((resource) => ({
    id: `resource:${resource.slug.join("/") || resource.title}`,
    kind: "resource",
    title: resource.title,
    summary: resource.description,
    href: joinSlugPath("/recursos", resource.slug),
    tags: uniqueTags([...resource.tags, ...resource.platforms]),
    meta: `${resource.category} · ${resource.license}`,
    searchText: stripMarkdown(resource.content),
  }));

  const labItems: SearchableItem[] = labs.map((lab) => ({
    id: `lab:${lab.id}`,
    kind: "lab",
    title: lab.title,
    summary: lab.description,
    href: joinSlugPath("/laboratorios", lab.slug),
    tags: uniqueTags(lab.tags),
    meta: `${lab.category} · ${lab.difficulty} · ${lab.estimatedTime} min`,
    searchText: [
      ...lab.prerequisites,
      ...lab.relatedArticles,
      ...lab.relatedResources,
    ].join(" "),
  }));

  const projectItems: SearchableItem[] = projects.map((project) => ({
    id: `project:${project.id}`,
    kind: "project",
    title: project.title,
    summary: project.description,
    href: joinSlugPath("/projetos", project.slug),
    tags: uniqueTags([...project.tags, ...project.stack]),
    meta: `${project.category} · ${project.status}`,
    searchText: [
      project.license,
      ...project.relatedArticles,
      ...project.relatedResources,
      ...project.relatedLabs,
    ].join(" "),
  }));

  const contributionItems: SearchableItem[] =
    acceptedContributions.map(mapContributionItem);

  return [
    ...wikiItems,
    ...resourceItems,
    ...labItems,
    ...projectItems,
    ...contributionItems,
    ...forumItems,
    ...(extras.contributions ?? []),
    ...(extras.forum ?? []),
  ];
}
