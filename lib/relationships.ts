/**
 * Camada Zero
 *
 * Módulo: Relações
 *
 * Responsabilidade:
 * Resolver conteúdos relacionados
 * entre Wiki, Recursos,
 * Laboratórios e Projetos.
 */

export type ContentType =
  | "article"
  | "resource"
  | "lab"
  | "project";

export interface RelatedEntity {
  id: string;

  title: string;

  href: string;

  type: ContentType;
}

/**
 * Placeholder inicial.
 *
 * Na fase atual devolve as relações
 * recebidas. Futuramente irá consultar
 * o índice global de conteúdos.
 */
export async function resolveRelations(
  relations: RelatedEntity[] = [],
): Promise<RelatedEntity[]> {
  return relations;
}
