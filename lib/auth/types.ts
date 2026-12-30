/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contas, sessões e os tipos que as descrevem. Nada aqui lê a base de dados
 * nem fala com o GitHub — só define o que é um utilizador, uma sessão e o que
 * é preciso para os guardar.
 *
 * Decisões que estes tipos carregam (ADR-012, ADR-015):
 * - **Sem passwords.** Não há campo para hash porque não há password a guardar.
 * - **Sessão em tabela, não JWT.** Um token opaco revoga-se; um JWT não.
 * - **O e-mail do GitHub pode não existir.** Há contas sem e-mail público, e
 *   por isso `email` é opcional — ao contrário do esquema da 0.10.0, que o
 *   exigia. Corrigido na migração 0002.
 *
 * Dependências:
 * - nenhuma
 *
 * Utilizado por:
 * - lib/auth/session.ts
 * - lib/auth/github.ts
 * - lib/auth/stores/*.ts
 */

/** Provedores de identidade. Um hoje; a lista existe para haver mais. */
export const AUTH_PROVIDERS = [
  "github",
  "magic_link",
  "email_password",
  "passkey",
  "gitlab",
  "google",
] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

/** Quem está autenticado. O mínimo que a interface precisa. */
export type AuthUser = {
  id: string;
  handle: string;
  /** Nick publico, escolhido pelo utilizador. Unico. Quando preenchido, substitui o handle como nome de exibicao. */
  nick: string | null;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  createdAt: string;
  /** Bio opcional do perfil (máx. 280 chars). */
  bio: string | null;
  /** Assinatura opcional renderizada abaixo das respostas (máx. 180 chars). */
  signature: string | null;
  /** Equipa/grupo do utilizador no fórum (ex.: "Moderação", "Desenvolvimento"). */
  team?: string | null;
  /** Cargo/papel visível no fórum (ex.: "Administrador", "Membro"). */
  rank?: string | null;
  /** Pontos de reputação no fórum (default 0). */
  karma: number;
  /** Pontos gastáveis para trocar por recompensas (default 0). */
  points: number;
  /** Papel RBAC do utilizador (default member). */
  role?: string | null;
};

/** Uma conta tal como é guardada. Hoje igual a `AuthUser`. */
export type StoredUser = AuthUser & {
  provider: AuthProvider;
  /** Id do utilizador **no provedor**. É o que liga um login à mesma conta. */
  providerId: string;
};

/** Sessão ativa. O token nunca sai de um cookie `httpOnly`. */
export type Session = {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
};

/** Perfil devolvido pelo GitHub, já normalizado. */
export type GithubProfile = {
  providerId: string;
  handle: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
};

function safeAvatarUrl(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? trimmed
      : null;
  } catch {
    return null;
  }
}

/** O que a interface recebe: nunca o token, nunca o id do provedor. */
export function toAuthUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    handle: user.handle,
    nick: user.nick ?? null,
    displayName: user.displayName,
    email: user.email,
    avatarUrl: safeAvatarUrl(user.avatarUrl),
    createdAt: user.createdAt,
    bio: user.bio ?? null,
    signature: user.signature ?? null,
    team: user.team ?? null,
    rank: user.rank ?? null,
    karma: user.karma ?? 0,
    points: user.points ?? 0,
    role: user.role ?? null,
  };
}

/** `true` quando a sessão já expirou ou tem data inválida. */
export function isSessionExpired(
  session: Pick<Session, "expiresAt">,
  nowMs = Date.now(),
): boolean {
  const expiresAtMs = Date.parse(session.expiresAt);
  if (Number.isNaN(expiresAtMs)) return true;
  return expiresAtMs <= nowMs;
}
