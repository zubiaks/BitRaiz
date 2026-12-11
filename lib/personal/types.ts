/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contrato do armazenamento pessoal — favoritos, histórico, preferências e
 * progresso. É o Anel 2 (inscritos), mas começa por funcionar **sem conta**:
 * a implementação de browser guarda em localStorage, com a mesma interface
 * que um dia terá a implementação de servidor.
 *
 * A regra que torna isto possível: o que se guarda é sempre um par
 * (tipo, slug) — nunca um id de base de dados. Assim, migrar do browser para
 * a conta é copiar pares, não transformar dados.
 *
 * Dependências:
 * - nenhuma (só tipos)
 *
 * Utilizado por:
 * - lib/personal/history.ts        (guardar e ler)
 * - components/personal/*          (interface)
 */

/** Tipos de conteúdo que se podem guardar. Espelha `content/`. */
export const PERSONAL_KINDS = [
  "recurso",
  "artigo",
  "laboratorio",
  "projeto",
] as const;

export type PersonalKind = (typeof PERSONAL_KINDS)[number];

/** Um item guardado. `kind` + `slug` identificam-no em qualquer armazenamento. */
export type SavedItem = {
  kind: PersonalKind;
  slug: string;
  /** ISO 8601. Ordena a lista e permite «o que vi há mais tempo». */
  savedAt: string;
};

/** Estado de leitura de um laboratório. */
export type LabProgress = {
  slug: string;
  steps: number[];
  completedAt: string | null;
};

/** Preferências que mudam a experiência. */
export type PersonalPreferences = {
  /** «auto» segue o sistema operativo. */
  theme: "auto" | "dark" | "light";
  /** Mostrar só conteúdo de Iniciação / Intermédio / Avançado. */
  level: "todos" | "Iniciação" | "Intermédio" | "Avançado";
  /** Ocultar da lista de recursos as plataformas que não usa. */
  platforms: string[];
};

export const DEFAULT_PREFERENCES: PersonalPreferences = {
  theme: "auto",
  level: "todos",
  platforms: [],
};

/** Tudo o que é pessoal, num só objeto — é isto que se exporta e se migra. */
export type PersonalState = {
  version: 1;
  favourites: SavedItem[];
  history: SavedItem[];
  completed: SavedItem[];
  labs: LabProgress[];
  preferences: PersonalPreferences;
};

export const EMPTY_STATE: PersonalState = {
  version: 1,
  favourites: [],
  history: [],
  completed: [],
  labs: [],
  preferences: DEFAULT_PREFERENCES,
};

export function isPersonalKind(value: unknown): value is PersonalKind {
  return PERSONAL_KINDS.includes(value as PersonalKind);
}

/** Normaliza um item vindo do armazenamento; `null` se estiver inválido. */
export function normaliseItem(raw: unknown): SavedItem | null {
  if (!raw || typeof raw !== "object") return null;
  const entry = raw as Record<string, unknown>;

  if (!isPersonalKind(entry.kind)) return null;
  if (typeof entry.slug !== "string" || entry.slug.length === 0) return null;

  return {
    kind: entry.kind,
    slug: entry.slug,
    savedAt:
      typeof entry.savedAt === "string" && entry.savedAt.length > 0
        ? entry.savedAt
        : new Date().toISOString(),
  };
}

/** Normaliza o estado completo. Nunca lança: dados maus viram estado vazio. */
export function normaliseState(raw: unknown): PersonalState {
  if (!raw || typeof raw !== "object") return { ...EMPTY_STATE };
  const data = raw as Record<string, unknown>;

  const items = (value: unknown) =>
    Array.isArray(value)
      ? value
          .map(normaliseItem)
          .filter((item): item is SavedItem => item !== null)
      : [];

  const labs = Array.isArray(data.labs)
    ? data.labs
        .map((raw) => {
          if (!raw || typeof raw !== "object") return null;
          const entry = raw as Record<string, unknown>;
          if (typeof entry.slug !== "string" || entry.slug.length === 0) {
            return null;
          }
          return {
            slug: entry.slug,
            steps: Array.isArray(entry.steps)
              ? entry.steps.filter((step): step is number =>
                  Number.isInteger(step),
                )
              : [],
            completedAt:
              typeof entry.completedAt === "string" ? entry.completedAt : null,
          } satisfies LabProgress;
        })
        .filter((entry): entry is LabProgress => entry !== null)
    : [];

  const prefs = (data.preferences ?? {}) as Record<string, unknown>;
  const theme = ["auto", "dark", "light"].includes(String(prefs.theme))
    ? (prefs.theme as PersonalPreferences["theme"])
    : "auto";
  const level = ["todos", "Iniciação", "Intermédio", "Avançado"].includes(
    String(prefs.level),
  )
    ? (prefs.level as PersonalPreferences["level"])
    : "todos";
  const platforms = Array.isArray(prefs.platforms)
    ? prefs.platforms.filter((item): item is string => typeof item === "string")
    : [];

  return {
    version: 1,
    favourites: items(data.favourites),
    history: items(data.history),
    completed: items(data.completed),
    labs,
    preferences: { theme, level, platforms },
  };
}
