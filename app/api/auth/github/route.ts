/**
 * BitRaiz — início do login com GitHub.
 *
 * Gera `state` e o par PKCE, guarda o rascunho numa cookie `httpOnly` e manda
 * o browser para o GitHub. Nada é lido da base de dados aqui.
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
import { authorizeUrl, githubConfig } from "@/lib/auth/github";
import { authEnabled } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const config = githubConfig();

  if (!config || !authEnabled()) {
    // Configuração em falta não é erro do utilizador: volta para /entrar com
    // um aviso em vez de uma página de erro.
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
