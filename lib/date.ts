/**
 * Responsabilidade: formatação de datas timezone-safe.
 * Dependências: nenhuma.
 * Utilizado por: app/wiki/[...slug], app/recursos/[...slug], app/laboratorios/*,
 *               components/labs/LabSearch.
 */

const DATE_FMT = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Lisbon",
});

/**
 * Aceita:
 *   - "YYYY-MM-DD" (só data, interpretada como UTC midnight)
 *   - ISO completo "YYYY-MM-DDTHH:mm:ssZ"
 * Devolve:
 *   - "8 de dez. de 2026" se válida
 *   - "—" se inválida, vazia ou undefined
 */
export function formatDate(value: string | undefined | null): string {
  if (!value) return "—";
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return DATE_FMT.format(d);
}
