/**
 * BitRaiz — iniciar a ligação de uma identidade a uma sessão ativa.
 *
 * POST /api/auth/link/challenge
 * Corpo: { provider, providerSubject, email? }
 *
 * Exige sessão ativa recente (step-up, < 15 min). Resolve com a máquina de
 * estados. Se a identidade já pertencer a outro utilizador → 409. Se nova e
 * a sessão for do mesmo utilizador → cria desafio, devolve 200 com
 * challengeId e põe o token numa cookie httpOnly. Para provedores de e-mail,
 * envia um código OTP para o e-mail alvo; a conclusão exige esse código.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { reauthRequiredResponse } from "@/lib/auth/step-up-response";
import { resolveAuthOrLink } from "@/lib/auth/resolve";
import { AUTH_PROVIDERS, type AuthProvider } from "@/lib/auth/types";
import { EMAIL_PROVIDERS } from "@/lib/auth/identities";
import { recordAuditSafely } from "@/lib/admin/audit";
import { clientIp } from "@/lib/auth/email-auth";
import {
  generateOtpCode,
  hashSecret,
  OTP_TTL_SECONDS,
} from "@/lib/auth/email-challenges";
import { getEmailChallengeStore } from "@/lib/auth/email-store";
import { sendOtpEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHALLENGE_COOKIE = "bitraiz_desafio_token";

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
        message: "Inicia sessão para ligar uma identidade.",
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
    provider?: string;
    providerSubject?: string;
    email?: string | null;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const provider = String(body.provider ?? "").trim();
  const providerSubject = String(body.providerSubject ?? "").trim();
  const email = body.email ? String(body.email).trim() : null;

  if (!provider || !providerSubject) {
    return NextResponse.json(
      {
        error: "invalido",
        message: "provider e providerSubject são obrigatórios.",
      },
      { status: 400 },
    );
  }

  if (!(AUTH_PROVIDERS as readonly string[]).includes(provider)) {
    return NextResponse.json(
      { error: "invalido", message: "Provedor desconhecido." },
      { status: 400 },
    );
  }

  const isEmailProvider = EMAIL_PROVIDERS.includes(provider as AuthProvider);
  if (isEmailProvider && !email) {
    return NextResponse.json(
      {
        error: "invalido",
        message: "O e-mail é obrigatório para ligar por código.",
      },
      { status: 400 },
    );
  }

  const ipHash = hashSecret(clientIp(request));

  try {
    const resolution = await resolveAuthOrLink(identityStore, {
      provider: provider as AuthProvider,
      providerSubject,
      email,
      currentUserId: user.id,
    });

    switch (resolution.kind) {
      case "conflict":
        await recordAuditSafely({
          action: "link.challenge_created",
          actorId: user.id,
          targetType: "identity",
          targetId: hashSecret(`${provider}:${providerSubject}`),
          metadata: {
            provider,
            reason: "identity_owned_by_other_user",
            channel: isEmailProvider ? "email" : "oauth",
          },
          ipHash,
        });
        return NextResponse.json(
          {
            error: "conflito",
            message: "Esta identidade já pertence a outra conta.",
          },
          { status: 409 },
        );

      case "challenge_required": {
        // Para provedores de e-mail, envia OTP antes de devolver o desafio.
        if (isEmailProvider && email) {
          const otpCode = generateOtpCode();
          const otpExpiresAt = new Date(
            Date.now() + OTP_TTL_SECONDS * 1000,
          ).toISOString();

          const emailStore = await getEmailChallengeStore();
          const otpChallenge = await emailStore.create({
            id: `otp-link-${hashSecret(`${email}:${Date.now()}`).slice(0, 16)}`,
            channel: "otp",
            emailNormalized: email,
            secretHash: hashSecret(otpCode),
            expiresAt: otpExpiresAt,
            ipHash,
            userAgentHash: hashSecret(request.headers.get("user-agent") ?? ""),
          });

          await sendOtpEmail({
            to: email,
            code: otpCode,
            expiresAt: otpExpiresAt,
          });

          await recordAuditSafely({
            action: "email.challenge_requested",
            actorId: user.id,
            targetType: "email_challenge",
            targetId: otpChallenge.id,
            metadata: {
              channel: "otp",
              purpose: "link_verification",
              linkChallengeId: resolution.challengeId,
            },
            ipHash,
          });
        }

        const response = NextResponse.json({
          challengeId: resolution.challengeId,
          targetEmail: resolution.targetEmail,
          requiresOtp: isEmailProvider,
        });
        response.cookies.set(CHALLENGE_COOKIE, resolution.challengeToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax" as const,
          path: "/",
          maxAge: 600,
        });

        await recordAuditSafely({
          action: "link.challenge_created",
          actorId: user.id,
          targetType: "challenge",
          targetId: resolution.challengeId,
          metadata: {
            provider,
            targetEmail: resolution.targetEmail ?? null,
            requiresOtp: isEmailProvider,
          },
          ipHash,
        });

        return response;
      }

      case "signed_in":
      case "linked":
        await recordAuditSafely({
          action: "identity.linked",
          actorId: user.id,
          targetType: "identity",
          targetId: resolution.identityId,
          metadata: { provider, method: resolution.kind },
          ipHash,
        });
        return NextResponse.json({ linked: true, userId: resolution.userId });
    }
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Falha ao iniciar a ligação." },
      { status: 500 },
    );
  }
}
