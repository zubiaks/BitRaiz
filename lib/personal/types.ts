/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contrato do armazenamento pessoal — favoritos, histórico, preferências,
 * progresso e coleções. É o Anel 2 (inscritos), mas começa por funcionar
 * **sem conta**: a implementação de browser guarda em localStorage, com a
 * mesma interface que um dia terá a implementação de servidor.
 *
 * A regra que torna isto possível: o que se guarda é sempre um par
 * (tipo, slug) — nunca um id de base de dados. Assim, migrar do browser para
 * a conta é copiar pares, não transformar dados. As coleções seguem a mesma
 * regra: um nome e uma lista de pares. Quando a conta existir, cada coleção
 * é uma tabela com uma chave `(user_id, collection_id, kind, slug)` e não é
 * preciso mudar o formato dos dados que viajam.
 *
 * Dependências:
 * - nenhuma (só tipos)
 *
 * Utilizado por:
 * - lib/personal/store.ts           (guardar e ler)
 * - components/personal/*           (interface)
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

/** Uma coleção: um nome e uma lista de itens. `id` estável, `name` editável. */
export type Collection = {
  /** Identificador estável — o `name` pode mudar, o `id` não. */
  id: string;
  /** Nome escolhido pelo leitor. */
  name: string;
  /** Itens da coleção. A ordem é a de inserção. */
  items: SavedItem[];
  /** ISO 8601. Mostra «criada em». */
  createdAt: string;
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
  labs: LabProgress[];
  collections: Collection[];
  preferences: PersonalPreferences;
};

export const EMPTY_STATE: PersonalState = {
  version: 1,
  favourites: [],
  history: [],
  labs: [],
  collections: [],
  // ··· Cópia, não referência: se um dia alguém mutar
  // `EMPTY_STATE.preferences`, não muta `DEFAULT_PREFERENCES` para toda a app.
  preferences: { ...DEFAULT_PREFERENCES },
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

/**
 * Normaliza uma coleção vinda do armazenamento; `null` se estiver inválida.
 *
 * Regras: `id` e `name` têm de ser strings não vazias; `items` é uma lista
 * de pares válidos (ignora os inválidos); `createdAt` cai para o presente se
 * faltar. Uma coleção sem nome útil não é uma coleção — é lixo.
 */
export function normaliseCollection(raw: unknown): Collection | null {
  if (!raw || typeof raw !== "object") return null;
  const entry = raw as Record<string, unknown>;

  if (typeof entry.id !== "string" || entry.id.length === 0) return null;
  if (typeof entry.name !== "string") return null;

  const name = entry.name.trim();
  if (name.length === 0) return null;

  const items = Array.isArray(entry.items)
    ? entry.items
        .map(normaliseItem)
        .filter((item): item is SavedItem => item !== null)
    : [];

  return {
    id: entry.id,
    name,
    items,
    createdAt:
      typeof entry.createdAt === "string" && entry.createdAt.length > 0
        ? entry.createdAt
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

  const collections = Array.isArray(data.collections)
    ? data.collections
        .map(normaliseCollection)
        .filter((entry): entry is Collection => entry !== null)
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
    labs,
    collections,
    preferences: { theme, level, platforms },
  };
}
