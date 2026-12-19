import "server-only";

import type { Dialect } from "@/lib/db/dialect";
import { safeEqual } from "@/lib/auth/tokens";
import type {
  EmailChallengeChannel,
  EmailChallengeInput,
  EmailChallengeRecord,
  EmailChallengeStore,
  EmailChallengeVerification,
} from "@/lib/auth/email-challenges";
import { hashSecret } from "@/lib/auth/email-challenges";

function toIso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value ?? "");
}

function toRecord(row: Record<string, unknown>): EmailChallengeRecord {
  return {
    id: String(row.id),
    channel: row.channel as EmailChallengeChannel,
    emailNormalized: String(row.email_normalized),
    attempts: Number(row.attempts),
    expiresAt: toIso(row.expires_at),
    consumedAt: row.consumed_at == null ? undefined : toIso(row.consumed_at),
    createdAt: toIso(row.created_at),
    ipHash: row.ip_hash == null ? undefined : String(row.ip_hash),
    userAgentHash:
      row.user_agent_hash == null ? undefined : String(row.user_agent_hash),
  };
}

export class PostgresEmailChallengeStore implements EmailChallengeStore {
  constructor(private readonly db: Dialect) {}

  async create(input: EmailChallengeInput): Promise<EmailChallengeRecord> {
    const createdAt = new Date().toISOString();

    await this.db.query(
      `insert into auth_email_challenges
        (id, channel, email_normalized, secret_hash, attempts, expires_at,
         consumed_at, ip_hash, user_agent_hash, created_at)
       values ($1, $2, $3, $4, 0, $5, null, $6, $7, $8)`,
      [
        input.id,
        input.channel,
        input.emailNormalized,
        input.secretHash,
        input.expiresAt,
        input.ipHash ?? null,
        input.userAgentHash ?? null,
        createdAt,
      ],
    );

    return {
      id: input.id,
      channel: input.channel,
      emailNormalized: input.emailNormalized,
      attempts: 0,
      expiresAt: input.expiresAt,
      createdAt,
      ipHash: input.ipHash ?? undefined,
      userAgentHash: input.userAgentHash ?? undefined,
    };
  }

  async consumeBySecret(
    secretHash: string,
    channel: EmailChallengeChannel,
  ): Promise<EmailChallengeRecord | null> {
    const { rows } = await this.db.query(
      `update auth_email_challenges
        set consumed_at = now()
        where secret_hash = $1
          and channel = $2
          and consumed_at is null
          and expires_at > now()
        returning id, channel, email_normalized, attempts, expires_at,
                  consumed_at, created_at, ip_hash, user_agent_hash`,
      [secretHash, channel],
    );

    return rows[0] ? toRecord(rows[0]) : null;
  }

  async verifyOtp(
    emailNormalized: string,
    code: string,
    maxAttempts: number,
  ): Promise<EmailChallengeVerification> {
    return await this.db.transaction(async (tx) => {
      const { rows } = await tx.query(
        `select id, channel, email_normalized, secret_hash, attempts,
                expires_at, consumed_at, created_at, ip_hash, user_agent_hash
           from auth_email_challenges
          where email_normalized = $1
            and channel = 'otp'
            and consumed_at is null
          order by created_at desc
          limit 1`,
        [emailNormalized],
      );

      const row = rows[0];
      if (!row) return { ok: false, reason: "invalid" as const };

      if (Date.parse(toIso(row.expires_at)) <= Date.now()) {
        return { ok: false, reason: "expired" as const };
      }

      if (!safeEqual(hashSecret(code), String(row.secret_hash))) {
        const updated = await tx.query(
          `update auth_email_challenges
              set attempts = attempts + 1
            where id = $1
            returning attempts`,
          [String(row.id)],
        );
        const attempts = Number(
          updated.rows[0]?.attempts ?? Number(row.attempts) + 1,
        );

        if (attempts > maxAttempts) {
          await tx.query(
            `update auth_email_challenges set consumed_at = now() where id = $1`,
            [String(row.id)],
          );
          return { ok: false, reason: "too_many_attempts" as const };
        }

        return { ok: false, reason: "invalid" as const };
      }

      const consumed = await tx.query(
        `update auth_email_challenges
            set consumed_at = now()
          where id = $1 and consumed_at is null
          returning id`,
        [String(row.id)],
      );

      if (consumed.rowCount !== 1) {
        return { ok: false, reason: "already_consumed" as const };
      }

      return {
        ok: true,
        challenge: {
          ...toRecord(row),
          consumedAt: new Date().toISOString(),
        },
      };
    });
  }

  async prune(olderThanIso: string): Promise<number> {
    const { rowCount } = await this.db.query(
      `delete from auth_email_challenges
        where expires_at < $1 or created_at < $1`,
      [olderThanIso],
    );

    return rowCount ?? 0;
  }
}
