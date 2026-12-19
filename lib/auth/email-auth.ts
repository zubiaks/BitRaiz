import "server-only";

import { randomUUID } from "node:crypto";

import { recordAuditSafely } from "@/lib/admin/audit";
import { sendMagicLinkEmail } from "@/lib/email";
import { getSiteUrl } from "@/lib/site";
import { getAuthStore, getIdentityStore } from "@/lib/auth";
import {
  MAGIC_LINK_TTL_SECONDS,
  displayNameFromEmail,
  hashSecret,
  normalizeEmailInput,
} from "@/lib/auth/email-challenges";
import {
  getEmailChallengeStore,
  getRateLimitStore,
} from "@/lib/auth/email-store";
import { randomToken } from "@/lib/auth/tokens";
import type { StoredUser } from "@/lib/auth/types";

export type MagicLinkRequestResult =
  | { ok: true; delivered: boolean }
  | {
      ok: false;
      reason: "invalid_email" | "rate_limited" | "error";
      retryAfterSeconds?: number;
    };

export type EmailSignInResult =
  | { kind: "signed_in"; user: StoredUser; identityId: string }
  | { kind: "conflict" };

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function checkEmailRateLimits(
  ipHash: string,
  emailNormalized: string,
): Promise<{ allowed: true } | { allowed: false; retryAfterSeconds: number }> {
  const store = await getRateLimitStore();
  const emailKey = hashSecret(emailNormalized);
  const checks = [
    { key: `ip:${ipHash}`, window: 15 * 60, limit: 5 },
    { key: `email:${emailKey}`, window: 15 * 60, limit: 3 },
    { key: `email:${emailKey}:hour`, window: 60 * 60, limit: 10 },
  ];

  const counts = await Promise.all(
    checks.map((check) => store.hit(check.key, check.window)),
  );

  for (const index of checks.keys()) {
    if (counts[index] > checks[index].limit) {
      return { allowed: false, retryAfterSeconds: checks[index].window };
    }
  }

  return { allowed: true };
}

export async function requestMagicLinkEmail(input: {
  email: string;
  ip: string;
  userAgent: string;
}): Promise<MagicLinkRequestResult> {
  const emailNormalized = normalizeEmailInput(input.email);
  if (!emailNormalized) return { ok: false, reason: "invalid_email" };

  const ipHash = hashSecret(input.ip.trim() || "unknown");
  const limit = await checkEmailRateLimits(ipHash, emailNormalized);
  if (!limit.allowed) {
    return {
      ok: false,
      reason: "rate_limited",
      retryAfterSeconds: limit.retryAfterSeconds,
    };
  }

  try {
    const store = await getEmailChallengeStore();
    const id = randomUUID();
    const secret = randomToken(32);
    const expiresAt = new Date(
      Date.now() + MAGIC_LINK_TTL_SECONDS * 1000,
    ).toISOString();

    await store.create({
      id,
      channel: "magic_link",
      emailNormalized,
      secretHash: hashSecret(secret),
      expiresAt,
      ipHash,
      userAgentHash: hashSecret(input.userAgent),
    });

    const sent = await sendMagicLinkEmail({
      to: emailNormalized,
      url: `${getSiteUrl()}/entrar?token=${encodeURIComponent(secret)}`,
      expiresAt,
    });

    await recordAuditSafely({
      action: "email.challenge_requested",
      actorId: "anonymous",
      targetType: "email_challenge",
      targetId: id,
      metadata: { channel: "magic_link", delivered: sent.ok },
      ipHash,
    });

    return { ok: true, delivered: sent.ok };
  } catch {
    return { ok: false, reason: "error" };
  }
}

export async function signInWithMagicLink(
  email: string,
): Promise<EmailSignInResult> {
  const normalized = normalizeEmailInput(email);
  if (!normalized) return { kind: "conflict" };

  const identityStore = await getIdentityStore();
  const authStore = await getAuthStore();

  const existing = await identityStore.findIdentityByProvider(
    "magic_link",
    normalized,
  );
  if (existing) {
    const user = await authStore.findUserById(existing.userId);
    if (!user) return { kind: "conflict" };
    return { kind: "signed_in", user, identityId: existing.id };
  }

  if (await authStore.findUserByEmail(normalized)) {
    return { kind: "conflict" };
  }

  try {
    const user = await authStore.upsertUser({
      id: randomUUID(),
      handle: `membro-${randomUUID().slice(0, 8)}`,
      displayName: displayNameFromEmail(normalized),
      email: normalized,
      avatarUrl: null,
      createdAt: new Date().toISOString(),
      provider: "magic_link",
      providerId: normalized,
    });

    const identity = await identityStore.createIdentity(
      user.id,
      "magic_link",
      normalized,
      normalized,
    );

    return { kind: "signed_in", user, identityId: identity.id };
  } catch {
    const raced = await identityStore
      .findIdentityByProvider("magic_link", normalized)
      .catch(() => null);

    if (raced) {
      const user = await authStore.findUserById(raced.userId).catch(() => null);
      if (user) return { kind: "signed_in", user, identityId: raced.id };
    }

    return { kind: "conflict" };
  }
}
