/**
 * BitRaiz
 *
 * Responsabilidade: normalizar texto (minúsculas e sem acentos em pt-PT),
 * avaliar termos em qualquer ordem e fornecer uma camada de pesquisa global
 * extensível para novas secções (como o fórum).
 *
 * Dependências: nenhuma (corre no cliente e no servidor).
 */

export type SearchKind =
  "wiki" | "resource" | "lab" | "project" | "contribution" | "forum";

export type SearchableItem = {
  id: string;
  kind: SearchKind;
  title: string;
  summary: string;
  href: string;
  tags?: readonly string[];
  meta?: string;
  /** Texto adicional (ex.: corpo markdown) usado apenas na pesquisa. */
  searchText?: string;
};

export type SearchFilterKind = SearchKind | "all";

type ScoredEntry = {
  item: SearchableItem;
  score: number;
  index: number;
};

/** Minúsculas e sem diacríticos, para comparar termos de pesquisa. */
export function normalise(value: string): string {
  return value
    .toLocaleLowerCase("pt-PT")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Divide uma pesquisa em termos normalizados, ignorando espaços repetidos. */
export function tokeniseQuery(query: string): string[] {
  const cleaned = normalise(query.trim());
  if (!cleaned) return [];
  return cleaned.split(/\s+/).filter(Boolean);
}

/**
 * `true` quando todos os termos escritos aparecem no texto, em qualquer
 * ordem. Pesquisar "linux permissoes" encontra "Permissões no Linux".
 */
export function matchesTerms(terms: string[], ...fields: string[]): boolean {
  const normalisedTerms = terms.map(normalise).filter(Boolean);
  if (normalisedTerms.length === 0) return true;

  const haystack = normalise(fields.join(" "));

  return normalisedTerms.every((term) => haystack.includes(term));
}

function scoreItem(item: SearchableItem, terms: readonly string[]): number {
  if (terms.length === 0) return 0;

  const normTitle = normalise(item.title);
  const normSummary = normalise(item.summary);
  const normMeta = normalise(item.meta ?? "");
  const normSearchText = normalise(item.searchText ?? "");
  const normTags = (item.tags ?? []).map(normalise);

  let score = 0;

  for (const term of terms) {
    if (normTitle.includes(term)) {
      score += normTitle.startsWith(term) ? 6 : 4;
    }
    if (normTags.some((tag) => tag.includes(term))) {
      score += 3;
    }
    if (normSummary.includes(term)) {
      score += 2;
    }
    if (normMeta.includes(term)) {
      score += 1;
    }
    if (normSearchText.includes(term)) {
      score += 1;
    }
  }

  return score;
}

/**
 * Filtra itens globais por tipo e por termos normalizados.
 * Quando há pesquisa ativa, ordena por relevância mantendo a ordem original
 * em caso de empate.
 */
export function searchItems(
  items: readonly SearchableItem[],
  query: string,
  kind: SearchFilterKind = "all",
): SearchableItem[] {
  const terms = tokeniseQuery(query);
  const scored: ScoredEntry[] = [];

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];

    if (kind !== "all" && item.kind !== kind) {
      continue;
    }

    if (terms.length === 0) {
      scored.push({ item, score: 0, index });
      continue;
    }

    const matches = matchesTerms(
      terms,
      item.title,
      item.summary,
      item.meta ?? "",
      item.searchText ?? "",
      ...(item.tags ?? []),
    );

    if (!matches) {
      continue;
    }

    scored.push({
      item,
      score: scoreItem(item, terms),
      index,
    });
  }

  if (terms.length > 0) {
    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    });
  }

  return scored.map((entry) => entry.item);
}

/** Agrupa resultados por tipo mantendo a ordem de chegada. */
export function groupSearchResults(
  items: readonly SearchableItem[],
): Partial<Record<SearchKind, SearchableItem[]>> {
  const grouped: Partial<Record<SearchKind, SearchableItem[]>> = {};

  for (const item of items) {
    if (!grouped[item.kind]) {
      grouped[item.kind] = [];
    }
    grouped[item.kind]!.push(item);
  }

  return grouped;
}
