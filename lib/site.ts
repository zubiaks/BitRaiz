/**
 * BitRaiz
 *
 * Responsabilidade:
 * Identidade pública do projeto num só sítio: nome, sigla, descrições,
 * URL base e chaves de armazenamento.
 *
 * Porquê aqui e não espalhado: o nome mudou uma vez (Camada Zero → BitRaiz) e
 * mudou em 84 ficheiros. Uma mudança de identidade deve ser uma edição de um
 * ficheiro, não uma caça ao texto. Tudo o que é *conteúdo* (o nome de um
 * projeto publicado, por exemplo) continua nos ficheiros de conteúdo.
 *
 * Dependências:
 * - nenhuma
 */

export const SITE = {
  /** Nome público, como aparece na interface e nos metadados. */
  name: "BitRaiz",
  /** Sigla usada no ícone, no manifest e em espaços curtos. */
  shortName: "BitRaiz",
  /** Sigla de duas letras para o ícone. */
  initials: "BR",
  /** Nome em minúsculas, para chaves de armazenamento e nomes de ficheiro. */
  slug: "bitraiz",
  /** Nome do repositório no GitHub. */
  repo: "BitRaiz",
  /** Endereço público do repositório no GitHub. */
  repoUrl: "https://github.com/zubiaks/BitRaiz",
  /** Idioma e região de referência. */
  locale: "pt_PT",
  /** Descrição de uma linha, usada nos metadados. */
  tagline: "Conhecimento informático em português",
  /** Descrição longa, usada em metadados e manifest. */
  description:
    "Plataforma comunitária de informática com artigos, recursos e laboratórios práticos em português europeu.",
  /** Autor / responsável. */
  author: "Zubiaks",
} as const;

/**
 * Chaves de armazenamento local.
 *
 * Mudam de nome com a identidade — mas com migração: `readMigratedStorage()`
 * lê a chave antiga quando a nova está vazia, para ninguém perder o que guardou.
 */
export const STORAGE_KEYS = {
  personal: "bitraiz:personal:v1",
  theme: "bitraiz:theme",
  cookieConsent: "bitraiz-cookie-consent-v1",
} as const;

/** Chaves da identidade anterior. Só de leitura, para migrar. */
export const LEGACY_STORAGE_KEYS = {
  personal: "camada-zero:personal:v1",
  theme: "camada-zero:theme",
  cookieConsent: "camada-zero-cookie-consent-v1",
} as const;

/**
 * Lê um valor do `localStorage` com fallback automático para a chave legada.
 */
export function readMigratedStorage(
  currentKey: string,
  legacyKey: string,
): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return (
      window.localStorage.getItem(currentKey) ??
      window.localStorage.getItem(legacyKey)
    );
  } catch {
    return null;
  }
}

/**
 * Devolve o URL canónico da plataforma sem barra final.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!raw) {
    const vercelUrl = process.env.VERCEL_URL?.trim();
    if (vercelUrl) {
      return `https://${vercelUrl.replace(/^https?:\/\//i, "").replace(/\/+$/, "")}`;
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXT_PUBLIC_SITE_URL is required in production.");
    }

    return "http://localhost:3000";
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Protocolo inválido");
    }
    return raw.replace(/\/+$/, "");
  } catch {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid URL: "${raw}".`);
    }
    return "http://localhost:3000";
  }
}
