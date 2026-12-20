/**
 * BitRaiz — consome um código de recuperação.
 *
 * POST /api/auth/recovery-codes/consume
 * Corpo: { code }
 *
 * Público (com rate-limit na camada de rede). Consome atómicamente um código
 * (used_at IS NULL), cria sessão com `authenticated_at = now()` e emite
 * `auth.login` / `session.created`. Nunca confirma se o código existe — só se
 * foi usado com sucesso ou não.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { authEnabled, startSession, getAuthStore } from "@/lib/auth";
import { recordAuditSafely } from "@/lib/admin/audit";
import { clientIp } from "@/lib/auth/email-auth";
import { hashSecret } from "@/lib/auth/email-challenges";
import { getWebauthnStore } from "@/lib/auth/webauthn-store";
import { hashSecret as hashRecoveryCode } from "@/lib/auth/webauthn";
import { SESSION_COOKIE, SESSION_DAYS, cookieOptions } from "@/lib/auth/tokens";
import type { StoredUser } from "@/lib/auth/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "indisponivel", message: "Autenticação não configurada." },
      { status: 503 },
    );
  }

  let body: { code?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!code) {
    return NextResponse.json(
      { error: "invalido", message: "Código obrigatório." },
      { status: 400 },
    );
  }

  const ipHash = hashSecret(clientIp(request));
  const codeHash = hashRecoveryCode(code);
  const webauthnStore = await getWebauthnStore();

  const consumption = await webauthnStore.consumeRecoveryCode(codeHash);
  if (!consumption.ok) {
    await recordAuditSafely({
      action: "auth.login_failed_burst",
      actorId: "anonymous",
      targetType: "identity",
      targetId: hashSecret(code),
      metadata: { reason: consumption.reason, outcome: "rejected" },
      ipHash,
    });
    return NextResponse.json(
      { error: "invalido", message: "Código inválido ou já usado." },
      { status: 401 },
    );
  }

  const { userId } = consumption;

  const authStore = await getAuthStore();
  const user = await authStore.findUserById(userId);
  if (!user) {
    await recordAuditSafely({
      action: "auth.login_failed_burst",
      actorId: "anonymous",
      targetType: "identity",
      targetId: hashSecret(code),
      metadata: { reason: "user_not_found", outcome: "rejected" },
      ipHash,
    });
    return NextResponse.json(
      { error: "invalido", message: "Código inválido." },
      { status: 401 },
    );
  }

  const session = await startSession(user as StoredUser);
  const response_ = NextResponse.json({
    ok: true,
    userId: user.id,
    redirect: "/perfil",
  });
  response_.cookies.set(
    SESSION_COOKIE,
    session,
    cookieOptions(SESSION_DAYS * 24 * 60 * 60),
  );

  await recordAuditSafely({
    action: "auth.login",
    actorId: user.id,
    targetType: "identity",
    targetId: hashSecret(code),
    metadata: { remaining: consumption.remaining, outcome: "success" },
    ipHash,
  });
  await recordAuditSafely({
    action: "session.created",
    actorId: user.id,
    targetType: "session",
    targetId: "recovery_code_session",
    metadata: { authMethod: "recovery_code" },
    ipHash,
  });

  return response_;
}
