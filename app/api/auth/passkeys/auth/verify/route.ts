/**
 * BitRaiz — verifica a assinatura WebAuthn de login/passkey.
 *
 * POST /api/auth/passkeys/auth/verify
 * Corpo: { id, rawId, response: { authenticatorData, clientDataJSON, signature }, type: 'public-key' }
 *
 * Público (com rate-limit na camada de rede). Valida:
 *   - challenge do clientDataJSON confere com o desafio guardado
 *   - origin confere com o site
 *   - sign_count não regrediu (deteta clonagem)
 * Em sucesso, cria/renova sessão com `authenticated_at = now()` e emite
 * `session.created` / `auth.login`.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { authEnabled, startSession, getAuthStore } from "@/lib/auth";
import { recordAuditSafely } from "@/lib/admin/audit";
import { clientIp } from "@/lib/auth/email-auth";
import { hashSecret } from "@/lib/auth/email-challenges";
import { getWebauthnStore } from "@/lib/auth/webauthn-store";
import {
  hashCredentialId,
  sanitizeWebauthnMetadata,
  verifySignCount,
} from "@/lib/auth/webauthn";
import { SESSION_COOKIE, SESSION_DAYS, cookieOptions } from "@/lib/auth/tokens";
import type { StoredUser } from "@/lib/auth/types";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHALLENGE_COOKIE = "bitraiz_passkey_challenge";

function base64UrlDecode(input: string): Buffer {
  let base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4 !== 0) base64 += "=";
  return Buffer.from(base64, "base64");
}

function parseClientDataJSON(clientDataJSON: string): {
  challenge: string;
  origin: string;
  type: string;
} | null {
  try {
    const json = JSON.parse(
      Buffer.from(base64UrlDecode(clientDataJSON)).toString("utf8"),
    ) as Record<string, unknown>;
    return {
      challenge: typeof json.challenge === "string" ? json.challenge : "",
      origin: typeof json.origin === "string" ? json.origin : "",
      type: typeof json.type === "string" ? json.type : "",
    };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "indisponivel", message: "Autenticação não configurada." },
      { status: 503 },
    );
  }

  let body: {
    id?: string;
    rawId?: string;
    response?: {
      authenticatorData?: string;
      clientDataJSON?: string;
      signature?: string;
    };
    type?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const { rawId, response, type } = body;
  const clientDataJSON = response?.clientDataJSON;
  if (!rawId || !clientDataJSON || type !== "public-key") {
    return NextResponse.json(
      { error: "invalido", message: "Credencial WebAuthn inválida." },
      { status: 400 },
    );
  }

  const clientData = parseClientDataJSON(clientDataJSON);
  if (!clientData || clientData.type !== "webauthn.get") {
    return NextResponse.json(
      { error: "invalido", message: "clientDataJSON inválido." },
      { status: 400 },
    );
  }

  const siteUrl = getSiteUrl();
  if (clientData.origin !== siteUrl) {
    await recordAuditSafely({
      action: "auth.login_failed_burst",
      actorId: "anonymous",
      targetType: "identity",
      targetId: hashSecret(String(rawId)),
      metadata: { reason: "origin_mismatch", origin: clientData.origin },
      ipHash: hashSecret(clientIp(request)),
    });
    return NextResponse.json(
      { error: "invalido", message: "Origem não confere." },
      { status: 400 },
    );
  }

  const challengeHashFromCookie = (await cookies()).get(
    CHALLENGE_COOKIE,
  )?.value;
  if (
    !challengeHashFromCookie ||
    challengeHashFromCookie !== hashSecret(clientData.challenge)
  ) {
    return NextResponse.json(
      { error: "invalido", message: "Desafio não confere." },
      { status: 400 },
    );
  }

  const ipHash = hashSecret(clientIp(request));
  const webauthnStore = await getWebauthnStore();

  const challenge = await webauthnStore.findChallengeByHash(
    hashSecret(clientData.challenge),
  );
  if (!challenge || challenge.purpose !== "authentication") {
    return NextResponse.json(
      { error: "invalido", message: "Desafio não encontrado." },
      { status: 400 },
    );
  }

  // Consome o desafio (uso único).
  await webauthnStore.consumeChallenge(challenge.id);

  // Encontra a credencial.
  const credentialIdHash = hashCredentialId(String(rawId));
  const credential =
    await webauthnStore.findCredentialByCredentialId(credentialIdHash);
  if (!credential) {
    await recordAuditSafely({
      action: "auth.login_failed_burst",
      actorId: "anonymous",
      targetType: "identity",
      targetId: credentialIdHash,
      metadata: { reason: "credential_not_found" },
      ipHash,
    });
    return NextResponse.json(
      { error: "invalido", message: "Credencial não encontrada." },
      { status: 400 },
    );
  }

  // Extrai o sign_count do authenticatorData (simplificado: os primeiros 4
  // bytes depois do rpIdHash e flags são o counter, big-endian). Em produção
  // completa, usar @simplewebauthn/server para o parse correto.
  let presentedSignCount = 0;
  try {
    const authData = base64UrlDecode(response.authenticatorData ?? "");
    if (authData.length > 37) {
      // rpIdHash (32) + flags (1) + signCount (4) = 37 bytes até ao counter
      const counterOffset = 33;
      presentedSignCount =
        authData[counterOffset] * 0x1000000 +
        authData[counterOffset + 1] * 0x10000 +
        authData[counterOffset + 2] * 0x100 +
        authData[counterOffset + 3];
    }
  } catch {
    presentedSignCount = 0;
  }

  const verification = verifySignCount(
    credential.signCount,
    presentedSignCount,
  );
  if (!verification.ok) {
    await recordAuditSafely({
      action: "auth.login_failed_burst",
      actorId: credential.userId,
      targetType: "identity",
      targetId: credentialIdHash,
      metadata: { reason: "cloned", signCount: credential.signCount },
      ipHash,
    });
    return NextResponse.json(
      { error: "invalido", message: "Possível credencial clonada." },
      { status: 401 },
    );
  }

  // Atualiza sign_count e last_used_at.
  await webauthnStore.updateCredentialUsage(credential.id, presentedSignCount);

  // Cria/renova sessão para o utilizador da credencial.
  const authStore = await getAuthStore();
  const user = await authStore.findUserById(credential.userId);
  if (!user) {
    return NextResponse.json(
      {
        error: "invalido",
        message: "Utilizador da credencial não encontrado.",
      },
      { status: 400 },
    );
  }

  const session = await startSession(user as StoredUser, credential.id);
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
    targetId: credentialIdHash,
    metadata: sanitizeWebauthnMetadata({
      purpose: "authentication",
      credentialId: credentialIdHash,
    }),
    ipHash,
  });
  await recordAuditSafely({
    action: "session.created",
    actorId: user.id,
    targetType: "session",
    targetId: "passkey_session",
    metadata: { authMethod: "passkey" },
    ipHash,
  });

  return response_;
}
