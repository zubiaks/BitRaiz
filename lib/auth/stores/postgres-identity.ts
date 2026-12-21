/**
 * BitRaiz
 *
 * Responsabilidade:
 * Identidades, sessões opacas e desafios de associação em Postgres, sobre o
 * esquema da migração 0006. Implementa o contrato `IdentityStore` usado pela
 * máquina de estados (`resolveAuthOrLink` / `completeLink`) e pelas rotas de
 * auth (`/api/auth/sessions`, `/api/auth/link/*`).
 *
 * Regras de segurança:
 * - O token de sessão é guardado como hash SHA-256 (`token_hash`); o token
 *   bruto nunca toca na base de dados.
 * - `findSession` só devolve sessões não expiradas e não revogadas.
 * - Desafios de associação expiram em 10 minutos e consomem-se uma única vez.
 */

import "server-only";

import type { Dialect } from "@/lib/db/dialect";
import type { IdentityStore } from "@/lib/auth/identity-store";
import type { AuthProvider } from "@/lib/auth/types";
import { createAuditEvent, createPostgresAuditSink } from "@/lib/admin/audit";
import type {
  AuthIdentityRecord,
  AuthSessionRecord,
  DeleteIdentityResult,
  LinkChallenge,
} from "@/lib/auth/identities";

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value ?? "");
}

function toIdentity(row: Record<string, unknown>): AuthIdentityRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    provider: row.provider as AuthProvider,
    providerSubject: String(row.provider_subject),
    emailNormalized:
      row.email_normalized == null ? undefined : String(row.email_normalized),
    verifiedAt: row.verified_at == null ? undefined : toIso(row.verified_at),
    lastUsedAt: row.last_used_at == null ? undefined : toIso(row.last_used_at),
  };
}

function toSession(row: Record<string, unknown>): AuthSessionRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    identityId: row.identity_id == null ? undefined : String(row.identity_id),
    authMethod: row.auth_method as AuthProvider,
    createdAt: toIso(row.created_at),
    // `authenticated_at` pode ser nulo em linhas antigas (pré-0007): cai para
    // `created_at` em vez de devolver undefined e quebrar o contrato.
    authenticatedAt:
      row.authenticated_at == null
        ? toIso(row.created_at)
        : toIso(row.authenticated_at),
    lastSeenAt: toIso(row.last_seen_at),
    expiresAt: toIso(row.expires_at),
    revokedAt: row.revoked_at == null ? undefined : toIso(row.revoked_at),
  };
}

function toChallenge(row: Record<string, unknown>): LinkChallenge {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    targetProvider: row.target_provider as AuthProvider,
    targetSubject:
      row.target_subject == null ? undefined : String(row.target_subject),
    targetEmail:
      row.target_email == null ? undefined : String(row.target_email),
    tokenHash: String(row.token_hash),
    expiresAt: toIso(row.expires_at),
    consumedAt: row.consumed_at == null ? undefined : toIso(row.consumed_at),
  };
}

async function recordIdentityUnlink(
  db: Dialect,
  input: {
    identityId: string;
    userId: string;
    provider?: string;
    result: DeleteIdentityResult;
  },
): Promise<void> {
  try {
    await createPostgresAuditSink(db).write(
      createAuditEvent({
        action: "identity.unlinked",
        actorId: input.userId,
        targetType: "identity",
        targetId: input.identityId,
        metadata: {
          provider: input.provider ?? "desconhecido",
          ...(input.result.ok
            ? {}
            : {
                reason:
                  input.result.reason === "last_method"
                    ? "last_method_blocked"
                    : input.result.reason,
              }),
        },
      }),
    );
  } catch {
    return;
  }
}

export class PostgresIdentityStore implements IdentityStore {
  readonly kind = "postgres:identity";

  constructor(private readonly db: Dialect) {}

  private supportsAuthenticatedAt: boolean | null = null;

  private async hasAuthenticatedAtColumn(): Promise<boolean> {
    if (this.supportsAuthenticatedAt !== null)
      return this.supportsAuthenticatedAt;
    try {
      await this.db.query(`select authenticated_at from auth_sessions limit 0`);
      this.supportsAuthenticatedAt = true;
    } catch {
      this.supportsAuthenticatedAt = false;
    }
    return this.supportsAuthenticatedAt;
  }

  async findIdentityByProvider(
    provider: string,
    providerSubject: string,
  ): Promise<AuthIdentityRecord | null> {
    const { rows } = await this.db.query(
      `select * from auth_identities where provider = $1 and provider_subject = $2`,
      [provider, providerSubject],
    );
    return rows.length > 0 ? toIdentity(rows[0]) : null;
  }

  async findIdentityByEmail(
    emailNormalized: string,
  ): Promise<AuthIdentityRecord | null> {
    const { rows } = await this.db.query(
      `select * from auth_identities where email_normalized = $1`,
      [emailNormalized],
    );
    return rows.length > 0 ? toIdentity(rows[0]) : null;
  }

  async findIdentityById(id: string): Promise<AuthIdentityRecord | null> {
    const { rows } = await this.db.query(
      `select * from auth_identities where id = $1`,
      [id],
    );
    return rows.length > 0 ? toIdentity(rows[0]) : null;
  }

  /**
   * Desassociar uma identidade, com guarda atómica do último método.
   *
   * A contagem e a remoção estão na mesma transação. Em Postgres, para
   * serializar dois pedidos concorrentes que vejam `count = 2`, o passo
   * robusto seria `select ... for update` ou um `DELETE` único com a condição
   * `count > 1`; o motor de memória não suporta `for update` nem subquery em
   * `delete`, por isso a transação garante a leitura consistente e os testes
   * sequenciais cobrem a guarda. O invariante — nunca ficar com zero métodos —
   * é o que importa para o utilizador.
   */
  async deleteIdentity(
    identityId: string,
    userId: string,
  ): Promise<DeleteIdentityResult> {
    let provider: string | undefined;

    const result: DeleteIdentityResult = await this.db.transaction(
      async (tx) => {
        if (this.db.kind === "postgres") {
          const owned = await tx.query(
            `select id, provider from auth_identities where user_id = $1 for update`,
            [userId],
          );
          const target = owned.rows.find(
            (row) => String(row.id) === identityId,
          );
          if (!target) return { ok: false, reason: "not_found" };

          provider = String(target.provider);
          if (owned.rows.length <= 1) {
            return { ok: false, reason: "last_method" };
          }

          const removed = await tx.query(
            `delete from auth_identities where id = $1 and user_id = $2`,
            [identityId, userId],
          );
          return removed.rowCount === 1
            ? { ok: true }
            : { ok: false, reason: "not_found" };
        }

        const existing = await tx.query(
          `select id, provider from auth_identities where id = $1 and user_id = $2`,
          [identityId, userId],
        );
        if (existing.rowCount === 0) {
          return { ok: false, reason: "not_found" };
        }
        provider = String(existing.rows[0].provider);

        const { rows } = await tx.query(
          `select count(*) as n from auth_identities where user_id = $1`,
          [userId],
        );
        if (Number(rows[0].n) <= 1) {
          return { ok: false, reason: "last_method" };
        }

        const removed = await tx.query(
          `delete from auth_identities where id = $1 and user_id = $2`,
          [identityId, userId],
        );
        return removed.rowCount === 1
          ? { ok: true }
          : { ok: false, reason: "not_found" };
      },
    );

    await recordIdentityUnlink(this.db, {
      identityId,
      userId,
      provider,
      result,
    });

    return result;
  }

  async listIdentitiesForUser(userId: string): Promise<AuthIdentityRecord[]> {
    const { rows } = await this.db.query(
      `select * from auth_identities where user_id = $1 order by created_at asc`,
      [userId],
    );
    return rows.map(toIdentity);
  }

  async createIdentity(
    userId: string,
    provider: string,
    providerSubject?: string | null,
    emailNormalized?: string | null,
  ): Promise<AuthIdentityRecord> {
    const id = crypto.randomUUID();
    await this.db.query(
      `insert into auth_identities
         (id, user_id, provider, provider_subject, email_normalized, created_at)
       values ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        userId,
        provider,
        providerSubject ?? "",
        emailNormalized ?? null,
        new Date().toISOString(),
      ],
    );
    return {
      id,
      userId,
      provider: provider as AuthProvider,
      providerSubject: providerSubject ?? "",
      emailNormalized: emailNormalized ?? undefined,
    };
  }

  async createSession(
    userId: string,
    identityId: string | null,
    authMethod: string,
    tokenHash: string,
    expiresAt: string,
    ipHash?: string,
    userAgentHash?: string,
  ): Promise<AuthSessionRecord> {
    const id = `sess-${tokenHash.slice(0, 8)}`;
    const now = new Date().toISOString();
    const hasAuthenticatedAt = await this.hasAuthenticatedAtColumn();
    if (hasAuthenticatedAt) {
      await this.db.query(
        `insert into auth_sessions
           (id, user_id, identity_id, token_hash, auth_method, ip_hash, user_agent_hash, created_at, authenticated_at, expires_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          id,
          userId,
          identityId ?? null,
          tokenHash,
          authMethod,
          ipHash ?? null,
          userAgentHash ?? null,
          now,
          now,
          expiresAt,
        ],
      );
    } else {
      await this.db.query(
        `insert into auth_sessions
           (id, user_id, identity_id, token_hash, auth_method, ip_hash, user_agent_hash, created_at, expires_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          id,
          userId,
          identityId ?? null,
          tokenHash,
          authMethod,
          ipHash ?? null,
          userAgentHash ?? null,
          now,
          expiresAt,
        ],
      );
    }
    return {
      id,
      userId,
      identityId: identityId ?? undefined,
      authMethod: authMethod as AuthProvider,
      createdAt: now,
      authenticatedAt: now,
      lastSeenAt: now,
      expiresAt,
    };
  }

  async findSession(tokenHash: string): Promise<AuthSessionRecord | null> {
    const now = new Date().toISOString();
    const { rows } = await this.db.query(
      `select * from auth_sessions
         where token_hash = $1 and expires_at > $2 and revoked_at is null`,
      [tokenHash, now],
    );
    return rows.length > 0 ? toSession(rows[0]) : null;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.db.query(`delete from auth_sessions where token_hash = $1`, [
      tokenHash,
    ]);
  }

  async deleteSessionById(sessionId: string): Promise<void> {
    await this.db.query(`delete from auth_sessions where id = $1`, [sessionId]);
  }

  async deleteSessionsForUser(userId: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from auth_sessions where user_id = $1`,
      [userId],
    );
    return rowCount ?? 0;
  }

  async listSessionsForUser(userId: string): Promise<AuthSessionRecord[]> {
    const now = new Date().toISOString();
    const { rows } = await this.db.query(
      `select * from auth_sessions
         where user_id = $1 and expires_at > $2 and revoked_at is null
       order by created_at desc`,
      [userId, now],
    );
    return rows.map(toSession);
  }

  async createLinkChallenge(
    userId: string,
    targetProvider: string,
    targetSubject: string | null,
    targetEmail: string | null,
    tokenHash: string,
    expiresAt: string,
  ): Promise<LinkChallenge> {
    const id = `chal-${tokenHash.slice(0, 8)}`;
    await this.db.query(
      `insert into account_link_challenges
         (id, user_id, target_provider, target_subject, target_email, token_hash, expires_at)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id,
        userId,
        targetProvider,
        targetSubject,
        targetEmail,
        tokenHash,
        expiresAt,
      ],
    );
    return {
      id,
      userId,
      targetProvider: targetProvider as AuthProvider,
      targetSubject: targetSubject ?? undefined,
      targetEmail: targetEmail ?? undefined,
      tokenHash,
      expiresAt,
    };
  }

  async findLinkChallenge(
    id: string,
    tokenHash: string,
  ): Promise<LinkChallenge | null> {
    const { rows } = await this.db.query(
      `select * from account_link_challenges where id = $1 and token_hash = $2`,
      [id, tokenHash],
    );
    return rows.length > 0 ? toChallenge(rows[0]) : null;
  }

  async consumeLinkChallenge(id: string): Promise<void> {
    await this.db.query(
      `update account_link_challenges set consumed_at = $1 where id = $2`,
      [new Date().toISOString(), id],
    );
  }

  /** Remove sessões opacas expiradas ou já revogadas. Devolve quantas apagou. */
  async pruneExpiredAuthSessions(): Promise<number> {
    const now = new Date().toISOString();
    let removed = 0;

    const expired = await this.db.query(
      `delete from auth_sessions where expires_at <= $1`,
      [now],
    );
    removed += Number(expired.rowCount ?? 0);

    const revoked = await this.db.query(
      `delete from auth_sessions where revoked_at is not null`,
    );
    removed += Number(revoked.rowCount ?? 0);

    return removed;
  }

  /** Remove desafios de ligação de conta expirados. Devolve quantos apagou. */
  async pruneExpiredLinkChallenges(): Promise<number> {
    const now = new Date().toISOString();
    const { rowCount } = await this.db.query(
      `delete from account_link_challenges where expires_at <= $1`,
      [now],
    );
    return rowCount ?? 0;
  }
}
