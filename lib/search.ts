/**
 * BitRaiz
 *
 * Responsabilidade: normalizar texto para pesquisa — minúsculas, sem acentos.
 * "Análise" e "analise" são a mesma palavra para quem procura, e quem escreve
 * num teclado de telemóvel não põe acentos.
 *
 * Dependências: nenhuma (corre no cliente e no servidor).
 *
 * Utilizado por: components/wiki/WikiSearch, components/resources/ResourceSearch,
 *               components/labs/LabSearch.
 *
 * Porquê um módulo: a mesma função de sete linhas estava copiada em três
 * componentes. Uma correção (um acento novo, um locale diferente) teria de
 * ser feita em três sítios e ficaria feita em dois.
 */

/** Minúsculas e sem diacríticos, para comparar termos de pesquisa. */
export function normalise(value: string): string {
  return value
    .toLocaleLowerCase("pt-PT")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * `true` quando todos os termos escritos aparecem no texto, em qualquer
 * ordem. Pesquisar "linux permissoes" encontra "Permissões no Linux".
 */
export function matchesTerms(terms: string[], ...fields: string[]): boolean {
  if (terms.length === 0) return true;

  const haystack = normalise(fields.join(" "));

  return terms.every((term) => haystack.includes(term));
}
