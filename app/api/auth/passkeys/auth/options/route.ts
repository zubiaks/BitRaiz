/**
 * BitRaiz — opções de autenticação com passkey (WebAuthn).
 *
 * POST /api/auth/passkeys/auth/options
 * Corpo: { email? }
 *
 * Público. Gera um desafio WebAuthn (purpose = 'authentication') e devolve as
 * opções para `navigator.credentials.get()`. Se `email` for dado, filtra as
 * credenciais desse utilizador; caso contrário, o desafio é descobrível.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { recordAuditSafely } from "@/lib/admin/audit";
import { clientIp } from "@/lib/auth/email-auth";
import { hashSecret } from "@/lib/auth/email-challenges";
import { getWebauthnStore } from "@/lib/auth/webauthn-store";
import {
  WEBAUTHN_CHALLENGE_TTL_SECONDS,
  generateChallengeHash,
} from "@/lib/auth/webauthn";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHALLENGE_COOKIE = "bitraiz_passkey_challenge";

export async function POST(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "indisponivel", message: "Autenticação não configurada." },
      { status: 503 },
    );
  }

  let body: { email?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const email = body.email ? String(body.email).trim() : null;
  const ipHash = hashSecret(clientIp(request));
  const siteUrl = getSiteUrl();
  const rpId = new URL(siteUrl).hostname;

  let userId: string | null = null;
  if (email) {
    const user = await currentUser();
    // Se houver sessão ativa, usa o userId da sessão para step-up.
    if (user) {
      const sessionStore = await getIdentityStore();
      const session = await requireRecentSession(request, sessionStore);
      if (session) userId = session.userId;
    }
    // Caso contrário, o desafio é público (descoberta de credencial).
  }

  const challengeId = `chal-${generateChallengeHash()}`;
  const challengeHash = generateChallengeHash();
  const expiresAt = new Date(
    Date.now() + WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000,
  ).toISOString();

  const webauthnStore = await getWebauthnStore();
  await webauthnStore.createChallenge({
    id: challengeId,
    userId,
    purpose: "authentication",
    challengeHash,
    expiresAt,
  });

  await recordAuditSafely({
    action: "link.challenge_created",
    actorId: userId ?? "anonymous",
    targetType: "challenge",
    targetId: challengeId,
    metadata: { purpose: "authentication", rpId, email: email ?? null },
    ipHash,
  });

  const response = NextResponse.json({
    challengeId,
    rpId,
    origin: siteUrl,
    timeout: WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000,
    userId: userId ?? undefined,
  });

  response.cookies.set(CHALLENGE_COOKIE, challengeHash, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: WEBAUTHN_CHALLENGE_TTL_SECONDS,
  });

  return response;
}
