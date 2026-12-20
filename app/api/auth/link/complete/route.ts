/**
 * BitRaiz — concluir a ligação de uma identidade via desafio.
 *
 * POST /api/auth/link/complete
 * Corpo: { challengeId, token, otpCode? } (o token pode também vir da cookie
 * `bitraiz_desafio_token` se não estiver no corpo).
 *
 * Chama `completeLink`: valida o desafio (existir, não expirado, não
 * consumido), verifica OTP para provedores de e-mail, cria/reutiliza a
 * identidade e marca o desafio como consumido.
 * Um desafio inválido, expirado ou já usado → 409.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { completeLink } from "@/lib/auth/resolve";
import { hashSessionToken } from "@/lib/auth/tokens";
import { recordAuditSafely } from "@/lib/admin/audit";
import { sendSecurityAlertEmail } from "@/lib/email";
import { clientIp } from "@/lib/auth/email-auth";
import { hashSecret } from "@/lib/auth/email-challenges";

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
        message: "Inicia sessão para concluir a ligação.",
      },
      { status: 401 },
    );
  }

  let body: { challengeId?: string; token?: string; otpCode?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const challengeId = String(body.challengeId ?? "").trim();
  const token =
    body.token?.trim() || (await cookies()).get(CHALLENGE_COOKIE)?.value || "";
  const otpCode = body.otpCode ? String(body.otpCode).trim() : undefined;

  if (!challengeId || !token) {
    return NextResponse.json(
      { error: "invalido", message: "challengeId e token são obrigatórios." },
      { status: 400 },
    );
  }

  const ipHash = hashSecret(clientIp(request));

  try {
    const identityStore = await getIdentityStore();
    const resolution = await completeLink(identityStore, {
      challengeId,
      tokenHash: hashSessionToken(token),
      otpCode,
    });

    switch (resolution.kind) {
      case "linked": {
        await recordAuditSafely({
          action: "link.challenge_completed",
          actorId: user.id,
          targetType: "challenge",
          targetId: challengeId,
          metadata: {
            provider: resolution.identityId ? "linked" : "unknown",
            identityId: resolution.identityId,
          },
          ipHash,
        });
        await recordAuditSafely({
          action: "identity.linked",
          actorId: user.id,
          targetType: "identity",
          targetId: resolution.identityId,
          metadata: { userId: resolution.userId },
          ipHash,
        });

        // Alerta de segurança: novo método associado.
        void sendSecurityAlertEmail({
          to: user.email ?? "",
          event: "nova_identidade",
          handle: user.handle,
          detail: `Nova identidade ligada: ${resolution.identityId}`,
        }).catch(() => {});

        return NextResponse.json({ linked: true, userId: resolution.userId });
      }

      case "conflict": {
        const isExpired = resolution.reason === "challenge_expired";
        await recordAuditSafely({
          action: isExpired
            ? "link.challenge_expired"
            : "link.challenge_completed",
          actorId: user.id,
          targetType: "challenge",
          targetId: challengeId,
          metadata: {
            reason: resolution.reason,
            outcome: "rejected",
          },
          ipHash,
        });
        return NextResponse.json(
          {
            error: "conflito",
            message: "Este desafio não pode ser concluído.",
          },
          { status: 409 },
        );
      }

      case "signed_in":
      case "challenge_required":
        await recordAuditSafely({
          action: "link.challenge_completed",
          actorId: user.id,
          targetType: "challenge",
          targetId: challengeId,
          metadata: {
            reason: resolution.kind,
            outcome: "rejected",
          },
          ipHash,
        });
        return NextResponse.json(
          { error: "invalido", message: "Desafio não concluído." },
          { status: 409 },
        );
    }
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Falha ao concluir a ligação." },
      { status: 500 },
    );
  }
}
