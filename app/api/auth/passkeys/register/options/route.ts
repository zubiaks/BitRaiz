/**
 * BitRaiz — opções de registo de passkey (WebAuthn).
 *
 * POST /api/auth/passkeys/register/options
 * Corpo: { nickname? }
 *
 * Exige sessão recente (step-up, < 15 min). Gera um desafio WebAuthn
 * (purpose = 'registration'), guarda-o em `webauthn_challenges` e devolve as
 * opções para `navigator.credentials.create()`. O desafio bruto vai numa
 * cookie httpOnly para ser validado em `register/verify`.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { reauthRequiredResponse } from "@/lib/auth/step-up-response";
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

  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      {
        error: "sem-sessao",
        message: "Inicia sessão para registar uma passkey.",
      },
      { status: 401 },
    );
  }

  const identityStore = await getIdentityStore();
  const session = await requireRecentSession(request, identityStore);
  if (!session) {
    return reauthRequiredResponse();
  }

  let body: { nickname?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const nickname = body.nickname ? String(body.nickname).trim() : null;

  const ipHash = hashSecret(clientIp(request));
  const siteUrl = getSiteUrl();
  const rpId = new URL(siteUrl).hostname;

  const challengeId = `chal-${generateChallengeHash()}`;
  const challengeHash = generateChallengeHash();
  const expiresAt = new Date(
    Date.now() + WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000,
  ).toISOString();

  const webauthnStore = await getWebauthnStore();
  await webauthnStore.createChallenge({
    id: challengeId,
    userId: user.id,
    purpose: "registration",
    challengeHash,
    expiresAt,
  });

  await recordAuditSafely({
    action: "link.challenge_created",
    actorId: user.id,
    targetType: "challenge",
    targetId: challengeId,
    metadata: { purpose: "registration", rpId, provider: "passkey" },
    ipHash,
  });

  const response = NextResponse.json({
    challengeId,
    rpId,
    rpName: "BitRaiz",
    origin: siteUrl,
    userId: user.id,
    userName: user.handle,
    userDisplayName: user.displayName,
    nickname,
    timeout: WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000,
    excludeCredentials: [], // preenchido pelo client com credenciais já registadas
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
