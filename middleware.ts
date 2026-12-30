/**
 * BitRaiz — Middleware de proteção centralizada de rotas.
 *
 * Responsabilidade:
 * - Bloquear acesso a rotas que requerem sessão quando não há cookie de
 *   sessão presente (bitraiz_sessao).
 * - Redirecionar para /entrar com o URL original em `voltar` para voltar
 *   depois do login.
 *
 * Nota: a validação real da sessão (expiração, revogação) acontece nas
 * páginas e rotas API via `currentUser()`. O middleware apenas faz o
 * gateamento leve (cookie presente) para não requerer uma query de BD
 * em cada request.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE = "bitraiz_sessao";

/** Rotas públicas que não requerem sessão (prefixos exatos). */
const PUBLIC_PREFIXES = [
  "/",
  "/entrar",
  "/api/auth/",
  "/api/espacos/entrar",
  "/api/forum/",
  "/api/contribuicoes",
  "/api/media/",
  "/api/favoritos",
  "/api/activity/",
  "/_next/",
  "/static/",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest",
  "/logo.svg",
  "/apple-touch-icon.png",
  "/og/",
];

/** Rotas que requerem sessão (prefixos exatos). */
const PROTECTED_PREFIXES = [
  "/perfil",
  "/definicoes",
  "/meu-espaco",
  "/mensagens",
  "/admin",
  "/espacos/novo",
  "/espacos/gerir",
  "/espacos/[slug]/convites",
  "/api/espacos",
  "/api/auth/sessions",
  "/api/auth/sair",
  "/api/auth/apagar",
  "/api/auth/nick",
  "/api/auth/bio",
  "/api/auth/identities",
  "/api/auth/link/",
  "/api/auth/passkeys/",
  "/api/auth/magic-link",
  "/api/auth/otp",
  "/api/forum/[slug]/moderate",
];

function isPublic(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p));
}

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Ignorar rotas públicas e assets.
  if (isPublic(pathname)) return NextResponse.next();

  // Rotas protegidas: exigir cookie de sessão.
  if (isProtected(pathname)) {
    const hasSession = request.cookies.has(SESSION_COOKIE);
    if (!hasSession) {
      const loginUrl = new URL("/entrar", request.nextUrl.origin);
      loginUrl.searchParams.set("voltar", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Todas as rotas exceto:
     * - _next/static (arquivos estáticos internos)
     * - _next/image (otimização de imagem)
     * - favicon.ico (arquivo de ícone)
     * - arquivos na pasta public
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*$).*)",
  ],
};
