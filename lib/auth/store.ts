/**
 * BitRaiz
 *
 * Responsabilidade:
 * Contrato de armazenamento das contas e sessões, e as funções que a aplicação
 * usa — procurar sessão, criar sessão, terminar sessão.
 *
 * Mesma ideia do contrato das contribuições: a interface existe para que a
 * implementação possa ser outra. Hoje há uma (Postgres) e uma em memória para
 * os testes; amanhã pode haver outra sem tocar em nenhuma página.
 *
 * Regra de segurança: o token de sessão só existe em dois sítios — na cookie
 * `httpOnly` e na base de dados. Nunca em `localStorage`, nunca em HTML.
 *
 * Dependências:
 * - lib/auth/types
 * - lib/auth/tokens
 *
 * Utilizado por:
 * - lib/auth/index.ts
 * - app/api/auth/* (rotas)
 */

import type { AuthProvider, Session, StoredUser } from "@/lib/auth/types";

export interface AuthStore {
  readonly kind: string;

  /** Conta ligada a um utilizador do provedor, ou `null`. */
  findUserByProvider(
    provider: AuthProvider,
    providerId: string,
  ): Promise<StoredUser | null>;

  findUserById(id: string): Promise<StoredUser | null>;

  /** Conta por e-mail (normalizado na comparação). `null` se não houver. */
  findUserByEmail(email: string): Promise<StoredUser | null>;

  /** Conta por handle (ex.: `@ana`). `null` se não houver. */
  findUserByHandle(handle: string): Promise<StoredUser | null>;

  /**
   * Cria a conta ou atualiza o perfil de uma que já existe. Um login repetido
   * atualiza nome e avatar — o GitHub é a fonte da verdade do perfil.
   */
  upsertUser(user: StoredUser): Promise<StoredUser>;

  /** Define ou altera o nick publico do utilizador. */
  updateNick(userId: string, nick: string | null): Promise<string | null>;

  /** Define ou altera a bio pública do utilizador (máx. 280 carateres). */
  updateBio(userId: string, bio: string | null): Promise<string | null>;

  createSession(session: Session): Promise<Session>;

  /** Devolve a sessão **só** se não estiver expirada. */
  findSession(token: string): Promise<Session | null>;

  deleteSession(token: string): Promise<void>;

  /** Sessões de um utilizador — para o "terminar sessão em todo o lado". */
  deleteSessionsForUser(userId: string): Promise<number>;

  /** Remove sessões expiradas acumuladas, devolvendo quantas foram limpas. */
  pruneExpiredSessions?(): Promise<number>;
}

/**
 * Apagar uma conta é uma operação à parte do resto.
 *
 * Fica no mesmo contrato, mas num método só dela, por uma razão: o dia em que
 * houver dados que não se apagam (um registo mínimo exigido por lei, uma
 * contribuição que fica como «Membro eliminado») a decisão tem de estar num
 * sítio visível, não espalhada por três `delete`.
 */
export type AccountEraser = {
  /** Devolve o que apagou, para o relatório que o utilizador recebe. */
  eraseAccount: (userId: string) => Promise<ErasedAccount>;
};

export type ErasedAccount = {
  user: boolean;
  sessions: number;
  favourites: number;
  /** Projetos pessoais: apagados. Os editoriais em `content/` não são disto. */
  projects: number;
  /** Contribuições ficam, mas deixam de ter autor. Ver `contributions`. */
  contributionsAnonymised: number;
  /** Identidades (auth_identities) e sessões (auth_sessions) do modelo 0006. */
  identitiesDeleted: number;
  authSessionsRevoked: number;
  /** WebAuthn e códigos de recuperação (0012). */
  webauthnCredentialsDeleted: number;
  webauthnChallengesDeleted: number;
  recoveryCodesDeleted: number;
  /** Fórum: texto do autor anonimizado para «Membro eliminado». */
  threadsAnonymised: number;
  repliesAnonymised: number;
  /** Fórum: notificações apagadas e denúncias anonimizadas (0014). */
  notificationsDeleted: number;
  reportsAnonymized: number;
  /** Fórum (0016): preferências de notificação e mutes de tópico removidos. */
  preferencesDeleted: number;
  mutesDeleted: number;
  /** Fórum (0018): guardados de tópico removidos. */
  bookmarksDeleted: number;
  /** Perfil (0020): avatar_url, bio e signature limpos. */
  profileExtrasCleared: number;
  /** Leituras de tópico do fórum (0021) removidas. */
  threadReadsDeleted: number;
  /** Ficheiros de avatar/assinatura e uploads não anexados removidos. */
  mediaFilesDeleted: number;
  /** Registos `media_uploads` pendentes/órfãos removidos. */
  mediaUploadsDeleted: number;
};
