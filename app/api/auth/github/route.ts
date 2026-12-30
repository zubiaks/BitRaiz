/**
 * BitRaiz — início do login com GitHub.
 *
 * Gera `state` e o par PKCE, guarda o rascunho numa cookie `httpOnly` e manda
 * o browser para o GitHub. Nada é lido da base de dados aqui.
 *
 * Rate limiting: máximo de 10 pedidos por IP a cada 15 minutos, para evitar
 * abusos no ponto de entrada do fluxo OAuth.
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
import { clientIp, getRateLimitStore, hashSecret } from "@/lib/auth/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OAUTH_RATE_LIMIT = { windowSeconds: 15 * 60, limit: 10 };

async function checkOAuthRateLimit(ip: string): Promise<{
  allowed: boolean;
  retryAfterSeconds?: number;
}> {
  const store = await getRateLimitStore();
  const key = hashSecret(`oauth:github:${ip}`);
  const count = await store.hit(key, OAUTH_RATE_LIMIT.windowSeconds);
  if (count > OAUTH_RATE_LIMIT.limit) {
    return { allowed: false, retryAfterSeconds: OAUTH_RATE_LIMIT.windowSeconds };
  }
  return { allowed: true };
}

export async function GET(request: NextRequest) {
  const config = githubConfig();

  if (!config || !authEnabled()) {
    // Configuração em falta não é erro do utilizador: volta para /entrar com
    // um aviso em vez de uma página de erro.
    return NextResponse.redirect(
      new URL("/entrar?erro=indisponivel", request.nextUrl.origin),
    );
  }

  const rateLimit = await checkOAuthRateLimit(clientIp(request));
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: "muitos_pedidos",
        message:
          "Muitos pedidos de início de sessão. Tenta novamente em alguns minutos.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds ?? 900),
        },
      },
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
