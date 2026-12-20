/**
 * BitRaiz — regenera códigos de recuperação.
 *
 * POST /api/auth/recovery-codes/regenerate
 *
 * Exige sessão recente (step-up). Gera 10 códigos de uso único, invalida os
 * anteriores e devolve-os em claro **uma única vez**. Nunca guarda o código
 * em claro — só o hash.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { reauthRequiredResponse } from "@/lib/auth/step-up-response";
import { getWebauthnStore } from "@/lib/auth/webauthn-store";
import {
  generateRecoveryCodes,
  RECOVERY_CODE_COUNT,
} from "@/lib/auth/webauthn";
import { sendSecurityAlertEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
        message: "Inicia sessão para gerar códigos de recuperação.",
      },
      { status: 401 },
    );
  }

  const identityStore = await getIdentityStore();
  const session = await requireRecentSession(request, identityStore);
  if (!session) {
    return reauthRequiredResponse();
  }

  const webauthnStore = await getWebauthnStore();

  // Invalida códigos anteriores.
  await webauthnStore.deleteRecoveryCodes(user.id);

  // Gera novos códigos.
  const generated = generateRecoveryCodes(RECOVERY_CODE_COUNT);
  await webauthnStore.createRecoveryCodes(
    user.id,
    generated.map(({ id, codeHash }) => ({ id, codeHash })),
  );

  // Os códigos em claro só existem nesta resposta.
  // Alerta de segurança: códigos de recuperação regenerados.
  void sendSecurityAlertEmail({
    to: user.email ?? "",
    event: "codigos_recuperacao_regenerados",
    handle: user.handle,
    detail:
      "Gerados 10 novos códigos de uso único. Os anteriores foram invalidados.",
  }).catch(() => {});

  return NextResponse.json({
    codes: generated.map(({ code }) => code),
    count: RECOVERY_CODE_COUNT,
    aviso: "Guarde estes códigos. Não serão mostrados novamente.",
  });
}
