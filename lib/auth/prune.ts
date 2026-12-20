/**
 * BitRaiz
 *
 * Responsabilidade:
 * Limpeza oportunista de dados expirados ou consumidos nas tabelas de autenticação.
 * Correm em paralelo sem bloquear o utilizador, e cada contador é registado
 * em auditoria para o utilizador saber o que foi removido.
 *
 * Tabelas abrangidas:
 * - `sessions` (0001) — sessões opacas expiradas (tabela antiga).
 * - `auth_sessions` (0006) — sessões opacas expiradas ou já revogadas (tabela atual).
 * - `account_link_challenges` (0006) — desafios de ligação expirados.
 * - `auth_email_challenges` (0010) — desafios de e-mail (magic-link / OTP) expirados.
 * - `webauthn_challenges` (0012) — desafios WebAuthn expirados.
 * - `recovery_codes` (0012) — códigos de recuperação já consumidos.
 *
 * Dependências:
 * - lib/auth (stores)
 * - lib/auth/email-store (desafios de e-mail)
 * - lib/auth/webauthn-store (WebAuthn)
 * - lib/admin/audit (registo de sessão expirada)
 *
 * Utilizado por:
 * - app/api/auth/* (opcionalmente, após login ou ação sensível)
 * - scripts de manutenção (futuro)
 */

import "server-only";

import { recordAuditSafely } from "@/lib/admin/audit";
import { getAuthStore, getIdentityStore } from "@/lib/auth";
import { getEmailChallengeStore } from "@/lib/auth/email-store";
import { getWebauthnStore } from "@/lib/auth/webauthn-store";

export type PruneResult = {
  sessions: number;
  authSessions: number;
  linkChallenges: number;
  emailChallenges: number;
  webauthnChallenges: number;
  recoveryCodes: number;
  total: number;
};

/** Corre todas as limpezas e devolve os contadores. Nunca lança. */
export async function pruneExpiredData(): Promise<PruneResult> {
  const result: PruneResult = {
    sessions: 0,
    authSessions: 0,
    linkChallenges: 0,
    emailChallenges: 0,
    webauthnChallenges: 0,
    recoveryCodes: 0,
    total: 0,
  };

  try {
    result.sessions = await pruneSessions().catch(() => 0);
    result.authSessions = await pruneAuthIdentitySessions().catch(() => 0);
    result.linkChallenges = await pruneLinkChallenges().catch(() => 0);
    result.emailChallenges = await pruneEmailChallenges().catch(() => 0);
    result.webauthnChallenges = await pruneWebauthnChallenges().catch(() => 0);
    result.recoveryCodes = await pruneRecoveryCodes().catch(() => 0);
    result.total =
      result.sessions +
      result.authSessions +
      result.linkChallenges +
      result.emailChallenges +
      result.webauthnChallenges +
      result.recoveryCodes;
  } catch {
    // A limpeza nunca deve quebrar um pedido do utilizador.
  }

  try {
    await recordAuditSafely({
      action: "session.expired_pruned",
      actorId: "system",
      targetType: "session",
      targetId: "all",
      metadata: {
        sessions: result.sessions,
        authSessions: result.authSessions,
        linkChallenges: result.linkChallenges,
        emailChallenges: result.emailChallenges,
        webauthnChallenges: result.webauthnChallenges,
        recoveryCodes: result.recoveryCodes,
        total: result.total,
      },
    });
  } catch {
    // A auditoria de limpeza falhar não invalida a limpeza.
  }

  return result;
}

async function pruneSessions(): Promise<number> {
  try {
    const store = await getAuthStore();
    const fn = store.pruneExpiredSessions;
    return fn ? await fn().catch(() => 0) : 0;
  } catch {
    return 0;
  }
}

async function pruneAuthIdentitySessions(): Promise<number> {
  try {
    const store = await getIdentityStore();
    const fn = store.pruneExpiredAuthSessions;
    return fn ? await fn().catch(() => 0) : 0;
  } catch {
    return 0;
  }
}

async function pruneLinkChallenges(): Promise<number> {
  try {
    const store = await getIdentityStore();
    const fn = store.pruneExpiredLinkChallenges;
    return fn ? await fn().catch(() => 0) : 0;
  } catch {
    return 0;
  }
}

async function pruneEmailChallenges(): Promise<number> {
  try {
    const store = await getEmailChallengeStore();
    return await store.prune(new Date().toISOString()).catch(() => 0);
  } catch {
    return 0;
  }
}

async function pruneWebauthnChallenges(): Promise<number> {
  try {
    const store = await getWebauthnStore();
    const fn = store.pruneExpiredChallenges;
    return fn ? await fn().catch(() => 0) : 0;
  } catch {
    return 0;
  }
}

async function pruneRecoveryCodes(): Promise<number> {
  try {
    const store = await getWebauthnStore();
    const fn = store.pruneUsedRecoveryCodes;
    return fn ? await fn().catch(() => 0) : 0;
  } catch {
    return 0;
  }
}
