/**
 * BitRaiz
 *
 * Responsabilidade:
 * Implementação de `IdentityStore` em memória, apoiada em `MemoryDialect`.
 * Só para testes — permite exercitar a máquina de estados de `resolve.ts`
 * sem servidor de base de dados.
 *
 * Dependências:
 * - lib/db/memory (Dialect em memória)
 * - lib/auth/identities (tipos)
 */

import type { Dialect, SqlValue } from "@/lib/db/dialect";
import type { IdentityStore } from "@/lib/auth/identity-store";
import type { AuthProvider } from "@/lib/auth/types";
import type {
  AuthIdentityRecord,
  AuthSessionRecord,
  DeleteIdentityResult,
  LinkChallenge,
} from "@/lib/auth/identities";

const FIXED_NOW = "2026-12-19T18:00:00.000Z";

function toIdentity(row: Record<string, unknown>): AuthIdentityRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    provider: row.provider as AuthProvider,
    providerSubject: String(row.provider_subject),
    emailNormalized:
      row.email_normalized == null ? undefined : String(row.email_normalized),
    verifiedAt: row.verified_at == null ? undefined : String(row.verified_at),
    lastUsedAt: row.last_used_at == null ? undefined : String(row.last_used_at),
  };
}

function toSession(row: Record<string, unknown>): AuthSessionRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    identityId: row.identity_id == null ? undefined : String(row.identity_id),
    authMethod: row.auth_method as AuthProvider,
    createdAt: String(row.created_at),
    authenticatedAt:
      row.authenticated_at == null
        ? String(row.created_at)
        : String(row.authenticated_at),
    lastSeenAt: String(row.last_seen_at),
    expiresAt: String(row.expires_at),
    revokedAt: row.revoked_at == null ? undefined : String(row.revoked_at),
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
    expiresAt: String(row.expires_at),
    consumedAt: row.consumed_at == null ? undefined : String(row.consumed_at),
  };
}

/** Store de identidade em memória para testes de `resolve.ts`. */
export class TestIdentityStore implements IdentityStore {
  readonly kind = "test:identity";

  constructor(private readonly db: Dialect) {}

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
    providerSubject: string,
    emailNormalized?: string,
  ): Promise<AuthIdentityRecord> {
    const id = `idt-${provider}-${providerSubject}`;
    await this.db.query(
      `insert into auth_identities
         (id, user_id, provider, provider_subject, email_normalized, created_at)
       values ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        userId,
        provider,
        providerSubject,
        emailNormalized ?? null,
        FIXED_NOW,
      ],
    );
    return {
      id,
      userId,
      provider: provider as AuthProvider,
      providerSubject,
      emailNormalized,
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
        FIXED_NOW,
        FIXED_NOW,
        expiresAt,
      ],
    );
    return {
      id,
      userId,
      identityId: identityId ?? undefined,
      authMethod: authMethod as AuthProvider,
      createdAt: FIXED_NOW,
      authenticatedAt: FIXED_NOW,
      lastSeenAt: FIXED_NOW,
      expiresAt,
    };
  }

  async findSession(tokenHash: string): Promise<AuthSessionRecord | null> {
    const { rows } = await this.db.query(
      `select * from auth_sessions where token_hash = $1 and expires_at > $2 and revoked_at is null`,
      [tokenHash, FIXED_NOW],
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

  async deleteIdentity(
    identityId: string,
    userId: string,
  ): Promise<DeleteIdentityResult> {
    const existing = await this.db.query(
      `select id from auth_identities where id = $1 and user_id = $2`,
      [identityId, userId],
    );
    if (existing.rowCount === 0) return { ok: false, reason: "not_found" };

    const { rows } = await this.db.query(
      `select count(*) as n from auth_identities where user_id = $1`,
      [userId],
    );
    if (Number(rows[0].n) <= 1) return { ok: false, reason: "last_method" };

    const removed = await this.db.query(
      `delete from auth_identities where id = $1 and user_id = $2`,
      [identityId, userId],
    );
    return removed.rowCount === 1
      ? { ok: true }
      : { ok: false, reason: "not_found" };
  }

  async deleteSessionsForUser(userId: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from auth_sessions where user_id = $1`,
      [userId],
    );
    return rowCount ?? 0;
  }

  async listSessionsForUser(userId: string): Promise<AuthSessionRecord[]> {
    const { rows } = await this.db.query(
      `select * from auth_sessions
         where user_id = $1 and expires_at > $2 and revoked_at is null
       order by created_at desc`,
      [userId, FIXED_NOW],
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
      [FIXED_NOW, id],
    );
  }
}

export function makeTestStore(db: Dialect): IdentityStore {
  return new TestIdentityStore(db);
}

export type { SqlValue };
