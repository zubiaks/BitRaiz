/**
 * BitRaiz
 *
 * Módulo: utilitários partilhados dos loaders de conteúdo.
 *
 * Responsabilidade:
 * - Normalizar nomes de ficheiros a ignorar (README, templates, `_`, ocultos);
 * - Comparar identificadores de referências entre módulos.
 *
 * Regras:
 * - Não usar `endsWith` na comparação de referências:
 *   `lab-1` corresponde a `lab-11` (falso positivo corrigido em 0.5.0).
 */

/**
 * Ficheiros que nunca são conteúdo publicável:
 * README.md, ficheiros template-* / TEMPLATE-*, ficheiros ocultos (`.`)
 * e qualquer nome que comece por `_`.
 */
export function shouldIgnoreFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();

  return (
    lower === "readme.md" ||
    lower.startsWith("template-") ||
    lower.startsWith("_") ||
    lower.startsWith(".")
  );
}

/**
 * `true` quando `reference` aponta para `slug` em qualquer das formas
 * aceites pelo projeto (ver DECISOES-TECNICAS.md §12):
 *
 * - caminho de slug completo (`linux/laboratorio-001-vm-linux`)
 * - último segmento do slug (`laboratorio-001-vm-linux`)
 * - id completo (`lab-abc123`)
 * - id sem prefixo (`abc123`)
 *
 * A comparação é sempre por igualdade — nunca por sufixo.
 */
export function matchesReference(
  reference: string,
  slug: string[],
  id?: string,
): boolean {
  const value = reference
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "");

  if (!value || slug.length === 0) {
    return false;
  }

  const slugPath = slug.join("/");
  const lastSegment = slug[slug.length - 1];

  if (value === slugPath || value === lastSegment) {
    return true;
  }

  if (!id) {
    return false;
  }

  if (value === id) {
    return true;
  }

  const prefixEnd = id.indexOf("-");

  if (prefixEnd < 0) {
    return false;
  }

  return value === id.slice(prefixEnd + 1);
}
