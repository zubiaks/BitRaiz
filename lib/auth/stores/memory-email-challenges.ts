import type {
  EmailChallengeInput,
  EmailChallengeRecord,
  EmailChallengeStore,
  EmailChallengeVerification,
} from "@/lib/auth/email-challenges";
import { hashSecret } from "@/lib/auth/email-challenges";
import { safeEqual } from "@/lib/auth/tokens";

type StoredChallenge = EmailChallengeInput & {
  attempts: number;
  createdAt: string;
  consumedAt?: string;
};

function publicRecord(row: StoredChallenge): EmailChallengeRecord {
  return {
    id: row.id,
    channel: row.channel,
    emailNormalized: row.emailNormalized,
    attempts: row.attempts,
    expiresAt: row.expiresAt,
    consumedAt: row.consumedAt,
    createdAt: row.createdAt,
    ipHash: row.ipHash ?? undefined,
    userAgentHash: row.userAgentHash ?? undefined,
  };
}

export class MemoryEmailChallengeStore implements EmailChallengeStore {
  private readonly rows = new Map<string, StoredChallenge>();
  private readonly now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  async create(input: EmailChallengeInput): Promise<EmailChallengeRecord> {
    const row: StoredChallenge = {
      ...input,
      attempts: 0,
      createdAt: new Date(this.now()).toISOString(),
    };
    this.rows.set(input.id, row);
    return publicRecord(row);
  }

  async consumeBySecret(
    secretHash: string,
    channel: EmailChallengeInput["channel"],
  ): Promise<EmailChallengeRecord | null> {
    const row = [...this.rows.values()].find(
      (candidate) =>
        candidate.secretHash === secretHash && candidate.channel === channel,
    );

    if (!row || row.consumedAt || Date.parse(row.expiresAt) <= this.now()) {
      return null;
    }

    row.consumedAt = new Date(this.now()).toISOString();
    return publicRecord(row);
  }

  async verifyOtp(
    emailNormalized: string,
    code: string,
    maxAttempts: number,
  ): Promise<EmailChallengeVerification> {
    const row = [...this.rows.values()]
      .filter(
        (candidate) =>
          candidate.channel === "otp" &&
          candidate.emailNormalized === emailNormalized &&
          !candidate.consumedAt &&
          Date.parse(candidate.expiresAt) > this.now(),
      )
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];

    if (!row) return { ok: false, reason: "invalid" };

    if (!safeEqual(hashSecret(code), row.secretHash)) {
      row.attempts += 1;

      if (row.attempts > maxAttempts) {
        row.consumedAt = new Date(this.now()).toISOString();
        return { ok: false, reason: "too_many_attempts" };
      }

      return { ok: false, reason: "invalid" };
    }

    row.consumedAt = new Date(this.now()).toISOString();
    return { ok: true, challenge: publicRecord(row) };
  }

  async prune(olderThanIso: string): Promise<number> {
    const threshold = Date.parse(olderThanIso);
    let removed = 0;

    for (const [id, row] of this.rows) {
      if (
        Date.parse(row.expiresAt) < threshold ||
        Date.parse(row.createdAt) < threshold
      ) {
        this.rows.delete(id);
        removed += 1;
      }
    }

    return removed;
  }
}
