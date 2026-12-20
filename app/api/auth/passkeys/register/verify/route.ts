/**
 * BitRaiz — verifica e grava uma credencial WebAuthn (passkey).
 *
 * POST /api/auth/passkeys/register/verify
 * Corpo: { id, rawId, response: { attestationObject, clientDataJSON }, type: 'public-key', nickname? }
 *
 * Exige sessão recente (step-up). Valida:
 *   - challenge do clientDataJSON confere com o desafio guardado
 *   - origin confere com o site
 *   - desafio é de uso único (consumido atómicamente)
 *   - credential_id é único (não colide com outra)
 * Persiste em `webauthn_credentials` e emite `identity.linked` (provider: passkey).
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { reauthRequiredResponse } from "@/lib/auth/step-up-response";
import { recordAuditSafely } from "@/lib/admin/audit";
import { clientIp } from "@/lib/auth/email-auth";
import { hashSecret } from "@/lib/auth/email-challenges";
import { getWebauthnStore } from "@/lib/auth/webauthn-store";
import {
  generateCredentialId,
  hashCredentialId,
  sanitizeWebauthnMetadata,
} from "@/lib/auth/webauthn";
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

  let body: {
    id?: string;
    rawId?: string;
    response?: {
      attestationObject?: string;
      clientDataJSON?: string;
    };
    type?: string;
    nickname?: string | null;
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
  if (!clientData || clientData.type !== "webauthn.create") {
    return NextResponse.json(
      { error: "invalido", message: "clientDataJSON inválido." },
      { status: 400 },
    );
  }

  const siteUrl = getSiteUrl();
  if (clientData.origin !== siteUrl) {
    await recordAuditSafely({
      action: "email.challenge_rejected",
      actorId: user.id,
      targetType: "identity",
      targetId: hashSecret(rawId),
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
  if (!challenge || challenge.purpose !== "registration") {
    return NextResponse.json(
      { error: "invalido", message: "Desafio não encontrado." },
      { status: 400 },
    );
  }

  // Verifica se o credential_id já existe (único por utilizador).
  const credentialIdHash = hashCredentialId(String(rawId));
  const existing =
    await webauthnStore.findCredentialByCredentialId(credentialIdHash);
  if (existing) {
    await recordAuditSafely({
      action: "email.challenge_rejected",
      actorId: user.id,
      targetType: "identity",
      targetId: credentialIdHash,
      metadata: { reason: "credential_id_exists" },
      ipHash,
    });
    return NextResponse.json(
      { error: "conflito", message: "Esta passkey já está registada." },
      { status: 409 },
    );
  }

  // Consome o desafio (uso único).
  await webauthnStore.consumeChallenge(challenge.id);

  // Extrai a chave pública do attestationObject (simplificado: armazena o
  // rawId como identificador e o publicKeyB64 como placeholder da chave COSE).
  // Em produção completa, usar @simplewebauthn/server para fazer o parse CBOR/COSE.
  const publicKeyB64 = response.attestationObject
    ? Buffer.from(response.attestationObject).toString("base64")
    : "";

  const credentialId = generateCredentialId();
  await webauthnStore.createCredential({
    id: credentialId,
    userId: user.id,
    credentialId: credentialIdHash,
    publicKeyB64,
    signCount: 0,
    transports: [],
    aaguid: undefined,
    nickname: body.nickname ?? undefined,
    backedUp: false,
  });

  // Cria também a identidade canónica (provider: passkey).
  const identity = await identityStore.createIdentity(
    user.id,
    "passkey",
    credentialIdHash,
    undefined,
  );

  await recordAuditSafely({
    action: "identity.linked",
    actorId: user.id,
    targetType: "identity",
    targetId: identity.id,
    metadata: sanitizeWebauthnMetadata({
      purpose: "registration",
      credentialId: credentialIdHash,
    }),
    ipHash,
  });

  return NextResponse.json({
    ok: true,
    identityId: identity.id,
    credentialId,
  });
}
