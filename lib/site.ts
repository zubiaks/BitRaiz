/**
 * Camada Zero
 *
 * Responsabilidade:
 * Identidade pública do projeto num só sítio: nome, sigla, descrições e
 * chaves de armazenamento.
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
 * Mudam de nome com a identidade — mas com migração: `readMigrated()` lê a
 * chave antiga quando a nova está vazia, para ninguém perder o que guardou.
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
