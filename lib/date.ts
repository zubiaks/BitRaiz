/**
 * BitRaiz
 *
 * Responsabilidade: formatação de datas timezone-safe (`Europe/Lisbon`).
 * Dependências: nenhuma.
 * Utilizado por: todas as páginas e componentes que mostram uma data.
 */

const DATE_FMT = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Lisbon",
});

/**
 * O mesmo, por extenso ("8 de dezembro de 2026").
 */
const LONG_FMT = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Lisbon",
});

/**
 * Data curta com hora e minutos ("17 de dez. de 2026, 14:30") para
 * publicações de espaços, comentários e atividade recente.
 */
const DATE_TIME_FMT = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Lisbon",
});

function parseDateValue(value: string | undefined | null): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const iso = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T00:00:00Z`
    : trimmed;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDateLong(value: string | undefined | null): string {
  const d = parseDateValue(value);
  return d ? LONG_FMT.format(d) : "—";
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
  const d = parseDateValue(value);
  return d ? DATE_FMT.format(d) : "—";
}

/**
 * Formata um timestamp ISO com data curta e hora em `Europe/Lisbon`.
 */
export function formatDateTime(value: string | undefined | null): string {
  const d = parseDateValue(value);
  return d ? DATE_TIME_FMT.format(d) : "—";
}
