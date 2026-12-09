/**
 * Responsabilidade: formatação de datas timezone-safe.
 * Dependências: nenhuma.
 * Utilizado por: todas as páginas que mostram uma data. Uma data
 * formatada em cinco sítios diferentes é uma data que aparece de cinco
 * maneiras diferentes.
 */

const DATE_FMT = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Lisbon",
});

/**
 * O mesmo, por extenso ("8 de dezembro de 2026"). Era o formato que cinco
 * páginas reimplementavam com o seu próprio `Intl.DateTimeFormat` — cada uma
 * com um fuso diferente e uma forma diferente de tratar datas inválidas.
 */
const LONG_FMT = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Lisbon",
});

export function formatDateLong(value: string | undefined | null): string {
  if (!value) return "—";
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return LONG_FMT.format(d);
}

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
