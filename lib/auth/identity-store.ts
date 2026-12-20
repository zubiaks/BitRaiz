/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contrato de armazenamento de identidades, sessões e desafios de associação.
 * Mesma ideia do `AuthStore`: a interface existe para que a implementação
 * possa ser Postgres hoje e outra coisa amanhã sem tocar em páginas nem
 * rotas.
 *
 * Regra de segurança: o token de sessão só existe em dois sítios — na cookie
 * `httpOnly` e como hash na base de dados. Nunca em `localStorage`.
 *
 * Dependências:
 * - lib/auth/identities (tipos)
 *
 * Utilizado por:
 * - lib/auth/resolve.ts   (máquina de estados)
 * - app/api/auth/*        (rotas)
 */

import type {
  AuthIdentityRecord,
  AuthSessionRecord,
  DeleteIdentityResult,
  LinkChallenge,
} from "@/lib/auth/identities";

export interface IdentityStore {
  readonly kind: string;

  /** Identidade por provedor + subject do provedor. */
  findIdentityByProvider(
    provider: string,
    providerSubject: string,
  ): Promise<AuthIdentityRecord | null>;

  /** Identidade por email normalizado. */
  findIdentityByEmail(
    emailNormalized: string,
  ): Promise<AuthIdentityRecord | null>;

  /** Identidade pelo seu próprio id. */
  findIdentityById(id: string): Promise<AuthIdentityRecord | null>;

  /**
   * Desassociar uma identidade do utilizador — atómico e com guarda: nunca
   * deixa o utilizador sem nenhum método de entrada. Nunca apaga a sessão
   * atual; quem desassocia é quem está autenticado e escolhe o método.
   *
   * A verificação de contagem e a remoção acontecem na mesma transação, para
   * que dois pedidos simultâneos não removam o último método em conjunto.
   * Devolve `last_method` (não removeu, seria o último) ou `not_found` (a
   * identidade não existe ou não pertence ao utilizador).
   */
  deleteIdentity(
    identityId: string,
    userId: string,
  ): Promise<DeleteIdentityResult>;

  /** Identidades do utilizador, por ordem de ligação. */
  listIdentitiesForUser(userId: string): Promise<AuthIdentityRecord[]>;

  /** Cria uma identidade. `providerSubject` e `emailNormalized` são opcionais. */
  createIdentity(
    userId: string,
    provider: string,
    providerSubject?: string | null,
    emailNormalized?: string | null,
  ): Promise<AuthIdentityRecord>;

  /** Cria uma sessão opaca. `tokenHash` é SHA-256 do token bruto. */
  createSession(
    userId: string,
    identityId: string | null,
    authMethod: string,
    tokenHash: string,
    expiresAt: string,
    ipHash?: string,
    userAgentHash?: string,
  ): Promise<AuthSessionRecord>;

  /** Devolve a sessão só se não estiver expirada nem revogada. */
  findSession(tokenHash: string): Promise<AuthSessionRecord | null>;

  /** Revoga uma sessão (logout individual). */
  deleteSession(tokenHash: string): Promise<void>;

  /** Revoga uma sessão pelo id (nunca pelo token). */
  deleteSessionById(sessionId: string): Promise<void>;

  /** Revoga todas as sessões de um utilizador (logout em todo o lado). */
  deleteSessionsForUser(userId: string): Promise<number>;

  /** Sessões ativas de um utilizador, mais recentes primeiro. */
  listSessionsForUser(userId: string): Promise<AuthSessionRecord[]>;

  /** Cria um desafio de associação. */
  createLinkChallenge(
    userId: string,
    targetProvider: string,
    targetSubject: string | null,
    targetEmail: string | null,
    tokenHash: string,
    expiresAt: string,
  ): Promise<LinkChallenge>;

  /** Busca desafio por id e token hash. */
  findLinkChallenge(
    id: string,
    tokenHash: string,
  ): Promise<LinkChallenge | null>;

  /** Marca o desafio como consumido. */
  consumeLinkChallenge(id: string): Promise<void>;

  /** Limpeza de dados expirados. */
  pruneExpiredAuthSessions?(): Promise<number>;
  pruneExpiredLinkChallenges?(): Promise<number>;
}
