import "server-only";

import type { Dialect } from "@/lib/db/dialect";
import type {
  RecoveryCode,
  RecoveryCodeConsumption,
  RecoveryCodeInput,
  WebauthnChallenge,
  WebauthnChallengeInput,
  WebauthnCredential,
  WebauthnCredentialInput,
  WebauthnStore,
} from "@/lib/auth/webauthn";

function toIso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value ?? "");
}

function toCredential(row: Record<string, unknown>): WebauthnCredential {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    credentialId: String(row.credential_id),
    publicKeyB64: String(row.public_key_b64),
    signCount: Number(row.sign_count),
    transports: Array.isArray(row.transports)
      ? row.transports.map((t) => String(t))
      : [],
    aaguid: row.aaguid == null ? undefined : String(row.aaguid),
    nickname: row.nickname == null ? undefined : String(row.nickname),
    backedUp: Boolean(row.backed_up),
    createdAt: toIso(row.created_at),
    lastUsedAt: row.last_used_at == null ? undefined : toIso(row.last_used_at),
  };
}

function toChallenge(row: Record<string, unknown>): WebauthnChallenge {
  return {
    id: String(row.id),
    userId: row.user_id == null ? null : String(row.user_id),
    purpose: row.purpose as WebauthnChallenge["purpose"],
    challengeHash: String(row.challenge_hash),
    expiresAt: toIso(row.expires_at),
    usedAt: row.used_at == null ? undefined : toIso(row.used_at),
    createdAt: toIso(row.created_at),
  };
}

function toRecoveryCode(row: Record<string, unknown>): RecoveryCode {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    codeHash: String(row.code_hash),
    usedAt: row.used_at == null ? undefined : toIso(row.used_at),
    createdAt: toIso(row.created_at),
  };
}

export class PostgresWebauthnStore implements WebauthnStore {
  readonly kind = "postgres:webauthn";

  constructor(private readonly db: Dialect) {}

  async createChallenge(
    input: WebauthnChallengeInput,
  ): Promise<WebauthnChallenge> {
    const createdAt = new Date().toISOString();

    await this.db.query(
      `insert into webauthn_challenges
        (id, user_id, purpose, challenge_hash, expires_at, used_at, created_at)
       values ($1, $2, $3, $4, $5, null, $6)`,
      [
        input.id,
        input.userId ?? null,
        input.purpose,
        input.challengeHash,
        input.expiresAt,
        createdAt,
      ],
    );

    return {
      id: input.id,
      userId: input.userId,
      purpose: input.purpose,
      challengeHash: input.challengeHash,
      expiresAt: input.expiresAt,
      createdAt,
    };
  }

  async findChallengeByHash(
    challengeHash: string,
  ): Promise<WebauthnChallenge | null> {
    const { rows } = await this.db.query(
      `select * from webauthn_challenges where challenge_hash = $1`,
      [challengeHash],
    );
    return rows.length > 0 ? toChallenge(rows[0]) : null;
  }

  async consumeChallenge(id: string): Promise<void> {
    await this.db.query(
      `update webauthn_challenges set used_at = now() where id = $1`,
      [id],
    );
  }

  async createCredential(
    input: WebauthnCredentialInput,
  ): Promise<WebauthnCredential> {
    const createdAt = new Date().toISOString();

    await this.db.query(
      `insert into webauthn_credentials
        (id, user_id, credential_id, public_key_b64, sign_count, transports,
         aaguid, nickname, backed_up, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        input.id,
        input.userId,
        input.credentialId,
        input.publicKeyB64,
        input.signCount,
        input.transports,
        input.aaguid ?? null,
        input.nickname ?? null,
        input.backedUp ?? false,
        createdAt,
      ],
    );

    return {
      id: input.id,
      userId: input.userId,
      credentialId: input.credentialId,
      publicKeyB64: input.publicKeyB64,
      signCount: input.signCount,
      transports: input.transports,
      aaguid: input.aaguid ?? undefined,
      nickname: input.nickname ?? undefined,
      backedUp: input.backedUp ?? false,
      createdAt,
    };
  }

  async findCredentialByCredentialId(
    credentialId: string,
  ): Promise<WebauthnCredential | null> {
    const { rows } = await this.db.query(
      `select * from webauthn_credentials where credential_id = $1`,
      [credentialId],
    );
    return rows.length > 0 ? toCredential(rows[0]) : null;
  }

  async listCredentialsForUser(userId: string): Promise<WebauthnCredential[]> {
    const { rows } = await this.db.query(
      `select * from webauthn_credentials
       where user_id = $1
       order by created_at desc`,
      [userId],
    );
    return rows.map(toCredential);
  }

  async deleteCredential(id: string, userId: string): Promise<void> {
    await this.db.query(
      `delete from webauthn_credentials where id = $1 and user_id = $2`,
      [id, userId],
    );
  }

  async updateCredentialUsage(id: string, signCount: number): Promise<void> {
    await this.db.query(
      `update webauthn_credentials
         set sign_count = $2, last_used_at = now()
       where id = $1`,
      [id, signCount],
    );
  }

  async createRecoveryCodes(
    userId: string,
    codes: RecoveryCodeInput[],
  ): Promise<RecoveryCode[]> {
    const createdAt = new Date().toISOString();

    for (const code of codes) {
      await this.db.query(
        `insert into recovery_codes (id, user_id, code_hash, used_at, created_at)
         values ($1, $2, $3, null, $4)`,
        [code.id, userId, code.codeHash, createdAt],
      );
    }

    return codes.map((code) => ({
      id: code.id,
      userId,
      codeHash: code.codeHash,
      createdAt,
    }));
  }

  async findUnusedRecoveryCodes(userId: string): Promise<RecoveryCode[]> {
    const { rows } = await this.db.query(
      `select * from recovery_codes
       where user_id = $1 and used_at is null
       order by created_at asc`,
      [userId],
    );
    return rows.map(toRecoveryCode);
  }

  async consumeRecoveryCode(
    codeHash: string,
  ): Promise<RecoveryCodeConsumption> {
    return await this.db.transaction(async (tx) => {
      const { rows } = await tx.query(
        `select id, user_id, code_hash, used_at, created_at
           from recovery_codes
          where code_hash = $1
            and used_at is null
          limit 1`,
        [codeHash],
      );

      const row = rows[0];
      if (!row) return { ok: false, reason: "not_found" as const };

      const consumed = await tx.query(
        `update recovery_codes
            set used_at = now()
          where id = $1 and used_at is null
          returning id`,
        [String(row.id)],
      );

      if (consumed.rowCount !== 1) {
        return { ok: false, reason: "already_used" as const };
      }

      const { rows: remainingRows } = await tx.query(
        `select count(*) as n from recovery_codes
           where user_id = $2 and used_at is null`,
        [String(row.user_id)],
      );

      return {
        ok: true,
        userId: String(row.user_id),
        remaining: Number(remainingRows[0]?.n ?? 0),
      };
    });
  }

  async deleteRecoveryCodes(userId: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from recovery_codes where user_id = $1`,
      [userId],
    );
    return rowCount ?? 0;
  }

  /** Remove desafios WebAuthn expirados. Devolve quantos apagou. */
  async pruneExpiredChallenges(): Promise<number> {
    const now = new Date().toISOString();
    const { rowCount } = await this.db.query(
      `delete from webauthn_challenges where expires_at <= $1`,
      [now],
    );
    return rowCount ?? 0;
  }

  /** Remove códigos de recuperação já consumidos. Devolve quantos apagou. */
  async pruneUsedRecoveryCodes(): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from recovery_codes where used_at is not null`,
    );
    return rowCount ?? 0;
  }
}
