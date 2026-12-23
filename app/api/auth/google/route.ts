/**
 * BitRaiz — início do login com Google (Gmail).
 *
 * Gera `state` e o par PKCE, guarda o rascunho numa cookie `httpOnly` e manda
 * o browser para o Google. Nada é lido da base de dados aqui.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  OAUTH_COOKIE,
  OAUTH_MINUTES,
  codeChallenge,
  cookieOptions,
  encodeDraft,
  randomToken,
  safeReturnTo,
} from "@/lib/auth/tokens";
import { authorizeUrl, googleConfig } from "@/lib/auth/google";
import { authEnabled } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const config = googleConfig();

  if (!config || !authEnabled()) {
    return NextResponse.redirect(
      new URL("/entrar?erro=indisponivel", request.nextUrl.origin),
    );
  }

  const draft = {
    state: randomToken(24),
    verifier: randomToken(48),
    returnTo: safeReturnTo(request.nextUrl.searchParams.get("voltar")),
  };

  const response = NextResponse.redirect(
    authorizeUrl(config, draft.state, codeChallenge(draft.verifier)),
  );

  response.cookies.set(
    OAUTH_COOKIE,
    encodeDraft(draft),
    cookieOptions(OAUTH_MINUTES * 60),
  );

  return response;
}
