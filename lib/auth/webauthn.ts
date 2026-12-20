/**
 * BitRaiz
 *
 * Responsabilidade:
 * Tipos, interface de armazenamento e helpers para WebAuthn (passkeys) e
 * códigos de recuperação. Nada aqui lê a base de dados — só define os
 * contratos que as rotas de auth usam.
 *
 * Decisões de segurança:
 * - **Challenge de uso único:** cada desafio é consumido após a verificação;
 *   replay é impossível.
 * - **sign_count:** deteta credenciais clonadas — se o counter do autenticador
 *   regredir face ao guardado, a verificação falha.
 * - **Códigos de recuperação:** só o hash fica na base de dados; o código em
 *   claro é devolvido apenas uma única vez, na resposta de geração.
 * - **Sem fusão silenciosa:** passkeys só se associam a uma sessão autenticada;
 *   nunca criam conta nova.
 *
 * Dependências:
 * - lib/auth/identities (normalizeEmail)
 * - lib/auth/email-challenges (hashSecret)
 * - lib/auth/tokens (safeEqual)
 *
 * Utilizado por:
 * - lib/auth/webauthn-store (factory)
 * - lib/auth/stores/postgres-webauthn.ts
 * - lib/auth/stores/memory-webauthn.ts
 * - app/api/auth/passkeys/* e /api/auth/recovery-codes/*
 */

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { safeEqual } from "@/lib/auth/tokens";

export type WebauthnPurpose = "registration" | "authentication" | "step_up";

export type WebauthnCredential = {
  id: string;
  userId: string;
  credentialId: string;
  publicKeyB64: string;
  signCount: number;
  transports: string[];
  aaguid?: string;
  nickname?: string;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt?: string;
};

export type WebauthnChallenge = {
  id: string;
  userId: string | null;
  purpose: WebauthnPurpose;
  challengeHash: string;
  expiresAt: string;
  usedAt?: string;
  createdAt: string;
};

export type RecoveryCode = {
  id: string;
  userId: string;
  codeHash: string;
  usedAt?: string;
  createdAt: string;
};

export type WebauthnChallengeInput = {
  id: string;
  userId: string | null;
  purpose: WebauthnPurpose;
  challengeHash: string;
  expiresAt: string;
};

export type WebauthnCredentialInput = {
  id: string;
  userId: string;
  credentialId: string;
  publicKeyB64: string;
  signCount: number;
  transports: string[];
  aaguid?: string | null;
  nickname?: string | null;
  backedUp?: boolean;
};

export type RecoveryCodeInput = {
  id: string;
  codeHash: string;
};

export type WebauthnVerification =
  | { ok: true; credential: WebauthnCredential }
  | { ok: false; reason: "not_found" | "cloned" | "invalid" };

export type RecoveryCodeConsumption =
  | { ok: true; userId: string; remaining: number }
  | { ok: false; reason: "not_found" | "already_used" };

/** Número de códigos de recuperação gerados por lote. */
export const RECOVERY_CODE_COUNT = 10;

/** TTL de um desafio WebAuthn: 5 minutos. */
export const WEBAUTHN_CHALLENGE_TTL_SECONDS = 5 * 60;

/** TTL de um desafio de step-up: 15 minutos (mesma janela da sessão). */
export const STEP_UP_CHALLENGE_TTL_SECONDS = 15 * 60;

export function hashSecret(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function generateChallengeHash(): string {
  return randomBytes(32).toString("base64url");
}

export function generateCredentialId(): string {
  return randomUUID();
}

export function generateRecoveryCode(): string {
  const bytes = randomBytes(6);
  const parts: string[] = [];
  for (let i = 0; i < 3; i++) {
    parts.push(
      bytes
        .subarray(i * 2, i * 2 + 2)
        .toString("hex")
        .toUpperCase(),
    );
  }
  return parts.join("-");
}

export function generateRecoveryCodeId(): string {
  return randomUUID();
}

export function generateRecoveryCodes(count: number = RECOVERY_CODE_COUNT): {
  code: string;
  codeHash: string;
  id: string;
}[] {
  return Array.from({ length: count }, () => {
    const code = generateRecoveryCode();
    return {
      id: generateRecoveryCodeId(),
      code,
      codeHash: hashSecret(code),
    };
  });
}

export function verifySignCount(
  stored: number,
  presented: number,
): { ok: true } | { ok: false; reason: "cloned" } {
  if (presented < stored) {
    return { ok: false, reason: "cloned" };
  }
  return { ok: true };
}

export function sanitizeWebauthnMetadata(metadata: {
  purpose?: WebauthnPurpose;
  credentialId?: string | null;
  remainingCodes?: number;
  reason?: string;
}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (metadata.purpose !== undefined) out.purpose = metadata.purpose;
  if (metadata.credentialId !== undefined)
    out.credentialId = metadata.credentialId ?? null;
  if (metadata.remainingCodes !== undefined)
    out.remainingCodes = metadata.remainingCodes;
  if (metadata.reason !== undefined) out.reason = metadata.reason;
  return out;
}

export interface WebauthnStore {
  readonly kind: string;

  /** Desafios. */
  createChallenge(input: WebauthnChallengeInput): Promise<WebauthnChallenge>;
  findChallengeByHash(challengeHash: string): Promise<WebauthnChallenge | null>;
  consumeChallenge(id: string): Promise<void>;

  /** Credenciais. */
  createCredential(input: WebauthnCredentialInput): Promise<WebauthnCredential>;
  findCredentialByCredentialId(
    credentialId: string,
  ): Promise<WebauthnCredential | null>;
  listCredentialsForUser(userId: string): Promise<WebauthnCredential[]>;
  deleteCredential(id: string, userId: string): Promise<void>;
  updateCredentialUsage(id: string, signCount: number): Promise<void>;

  /** Códigos de recuperação. */
  createRecoveryCodes(
    userId: string,
    codes: RecoveryCodeInput[],
  ): Promise<RecoveryCode[]>;
  findUnusedRecoveryCodes(userId: string): Promise<RecoveryCode[]>;
  consumeRecoveryCode(codeHash: string): Promise<RecoveryCodeConsumption>;
  deleteRecoveryCodes(userId: string): Promise<number>;

  /** Limpeza de dados expirados ou consumidos. */
  pruneExpiredChallenges?(): Promise<number>;
  pruneUsedRecoveryCodes?(): Promise<number>;
}

/** Hash do credential_id para armazenamento e comparação. */
export function hashCredentialId(credentialId: string): string {
  return hashSecret(credentialId);
}

/** Compara um desafio esperado com o apresentado, em tempo constante. */
export function compareChallengeHash(
  expected: string | null | undefined,
  presented: string | null | undefined,
): boolean {
  if (!expected || !presented) return false;
  return safeEqual(expected, presented);
}
