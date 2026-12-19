import { createHash, randomInt } from "node:crypto";

import { normalizeEmail } from "@/lib/auth/identities";

export type EmailChallengeChannel = "magic_link" | "otp";

export type EmailChallengeRecord = {
  id: string;
  channel: EmailChallengeChannel;
  emailNormalized: string;
  attempts: number;
  expiresAt: string;
  consumedAt?: string;
  createdAt: string;
  ipHash?: string;
  userAgentHash?: string;
};

export type EmailChallengeInput = {
  id: string;
  channel: EmailChallengeChannel;
  emailNormalized: string;
  secretHash: string;
  expiresAt: string;
  ipHash?: string | null;
  userAgentHash?: string | null;
};

export type EmailChallengeVerification =
  | { ok: true; challenge: EmailChallengeRecord }
  | {
      ok: false;
      reason: "invalid" | "expired" | "already_consumed" | "too_many_attempts";
    };

export interface EmailChallengeStore {
  create(input: EmailChallengeInput): Promise<EmailChallengeRecord>;
  consumeBySecret(
    secretHash: string,
    channel: EmailChallengeChannel,
  ): Promise<EmailChallengeRecord | null>;
  verifyOtp(
    emailNormalized: string,
    code: string,
    maxAttempts: number,
  ): Promise<EmailChallengeVerification>;
  prune(olderThanIso: string): Promise<number>;
}

export interface RateLimitStore {
  hit(key: string, windowSeconds: number): Promise<number>;
  prune(olderThanIso: string): Promise<number>;
}

export const MAGIC_LINK_TTL_SECONDS = 15 * 60;
export const OTP_TTL_SECONDS = 10 * 60;
export const MAX_OTP_ATTEMPTS = 5;

export function hashSecret(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function generateOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function normalizeEmailInput(value: string): string | null {
  const email = normalizeEmail(value);
  if (email.length === 0 || email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;

  const [local, domain] = email.split("@");
  if (!local || !domain || !domain.includes(".")) return null;

  return email;
}

export function displayNameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const cleaned = local
    .replace(/[._-]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 60);

  return cleaned || "Membro";
}
