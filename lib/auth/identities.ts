/**
 * BitRaiz
 *
 * Responsabilidade:
 * Tipos de identidade canónica, sessões opacas e desafios de associação
 * (account linking). Nada aqui lê a base de dados — só define os contratos
 * que o `resolveAuthOrLink()` e as rotas de auth usam.
 *
 * Decisões que estes tipos carregam:
 * - **Identidade separada do utilizador.** Um utilizador (`users`) pode ter
 *   várias identidades ligadas (GitHub, magic_link, email_password…).
 * - **Token hashado.** A sessão guarda `token_hash` (SHA-256), nunca o token
 *   bruto. O token bruto só existe na cookie `httpOnly` e na memória do
 *   request que o gerou.
 * - **Desafio de associação.** Quando uma identidade já pertence a outro
 *   utilizador, não se faz merge silencioso: cria-se um desafio com expiração
 *   curta e exige-se confirmação (email verificado ou sessão ativa).
 *
 * Dependências:
 * - lib/auth/types (AuthProvider)
 *
 * Utilizado por:
 * - lib/auth/identity-store.ts  (contrato)
 * - lib/auth/resolve.ts         (máquina de estados)
 */

import type { AuthProvider } from "@/lib/auth/types";

/** Uma identidade canónica ligada a um utilizador e a um provedor. */
export interface AuthIdentityRecord {
  id: string;
  userId: string;
  provider: AuthProvider;
  providerSubject: string;
  emailNormalized?: string;
  verifiedAt?: string;
  lastUsedAt?: string;
}

/** Sessão opaca no servidor. Revogável individualmente ou em cascade. */
export interface AuthSessionRecord {
  id: string;
  userId: string;
  identityId?: string;
  authMethod: AuthProvider;
  createdAt: string;
  /** Quando a sessão foi autenticada (≠ `created_at` de um refresh). Para step-up. */
  authenticatedAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revokedAt?: string;
}

/** Desafio de associação: expira curto, consome-se uma vez. */
export interface LinkChallenge {
  id: string;
  userId: string;
  targetProvider: AuthProvider;
  targetSubject?: string;
  targetEmail?: string;
  tokenHash: string;
  expiresAt: string;
  consumedAt?: string;
}

/**
 * Resultado da resolução de auth ou link:
 * - `signed_in` — identidade conhecida, abre sessão para esse utilizador.
 * - `linked` — identidade nova ligada ao utilizador atual (ou ao do desafio).
 * - `conflict` — a identidade já pertence a outro utilizador; não se faz merge.
 * - `challenge_required` — é preciso confirmar (email ou sessão) antes de ligar.
 */
export type LinkResolution =
  | { kind: "signed_in"; userId: string; identityId: string }
  | { kind: "linked"; userId: string; identityId: string }
  | {
      kind: "conflict";
      reason:
        | "identity_owned_by_other_user"
        | "challenge_invalid"
        | "challenge_expired"
        | "challenge_already_consumed";
    }
  | {
      kind: "challenge_required";
      challengeId: string;
      targetEmail: string | null;
      challengeToken: string;
    };

/** Entrada da máquina de estados. */
export interface ResolveInputs {
  provider: AuthProvider;
  providerSubject: string;
  email: string | null;
  currentUserId: string | null;
  /**
   * Id do subjetivo no provedor. Para GitHub é o mesmo que `providerSubject`,
   * mas manter os dois separados permite a futuras fontes onde o `users` guarda
   * outro identificador (ex.: e-mail como subjetivo interno).
   */
  providerId?: string;
  /**
   * Procura um utilizador já existente por (provedor, subjetivo). Necessário
   * para bases antigas: a pessoa existe em `users` mas ainda não tem identidade
   * (0009 backfill). Sem isto, o login criaria um utilizador órfão.
   */
  findUserByProvider?: (
    provider: AuthProvider,
    providerId: string,
  ) => Promise<{ id: string } | null>;
  /** Procura um utilizador existente por e-mail normalizado. */
  findUserByEmail?: (emailNormalized: string) => Promise<{ id: string } | null>;
}

/** Provedores baseados em e-mail: exigem verificação de posse do e-mail antes de ligar. */
export const EMAIL_PROVIDERS: AuthProvider[] = ["magic_link", "email_password"];

/** Entrada de conclusão de desafio de associação. */
export interface CompleteLinkInputs {
  challengeId: string;
  tokenHash: string;
  /** Código OTP de 6 dígitos enviado para o e-mail alvo. Obrigatório para provedores de e-mail. */
  otpCode?: string;
}

/**
 * Resultado de `deleteIdentity` (desassociar um método). Tipado para o audit
 * registar `identity.unlinked` com `last_method_blocked` sem parsear strings.
 */
export type DeleteIdentityResult =
  { ok: true } | { ok: false; reason: "last_method" | "not_found" };

/** Normaliza email: trim + lowercase. Sem isto, `Ana@Exemplo.com` e `ana@example.com` são identidades distintas. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
