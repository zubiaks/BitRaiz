/**
 * BitRaiz
 *
 * Responsabilidade:
 * Tokens: gerar, guardar o rascunho do estado de OAuth e as cookies.
 *
 * Porquê PKCE: mesmo com um `client_secret`, um código de autorização
 * interceptado (log, referrer, histórico) serviria para entrar. Com PKCE, o
 * código só troca por sessão se quem o troca tiver o `code_verifier` que
 * originou o pedido — e esse nunca sai do servidor.
 *
 * Porquê `state` **e** cookie de rascunho: o `state` sozinho não liga o
 * callback ao browser que o pediu. O rascunho vai numa cookie `httpOnly` com
 * o `state` lá dentro; o callback só aceita se os dois coincidirem.
 *
 * Dependências:
 * - node:crypto
 *
 * Utilizado por:
 * - app/api/auth/github/route.ts
 * - app/api/auth/callback/github/route.ts
 * - app/api/auth/sair/route.ts
 */

import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** Nome da cookie de sessão. */
export const SESSION_COOKIE = "bitraiz_sessao";
/** Rascunho de OAuth: `state`, `verifier` e para onde voltar. Vive 10 minutos. */
export const OAUTH_COOKIE = "bitraiz_oauth";

/** Sessão: 30 dias. Longo para não obrigar a entrar a cada visita. */
export const SESSION_DAYS = 30;
/** Rascunho de OAuth: minutos. Um login que demora mais do que isto não é um login. */
export const OAUTH_MINUTES = 10;

/** 32 bytes em base64url: 256 bits de entropia. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Desafio PKCE S256: `base64url(sha256(verifier))`. */
export function codeChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

/** Hash SHA-256 em hexadecimal para armazenar tokens de sessão com segurança. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Comparação em tempo constante — `===` numa string de segredo é um oráculo. */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export type OAuthDraft = {
  state: string;
  verifier: string;
  /** Só caminhos internos. Um `returnTo` com `//` ou `/\` é um open redirect. */
  returnTo: string;
};

/** Um `returnTo` só é aceite se for um caminho relativo da própria plataforma. */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value) return "/perfil";
  const trimmed = value.trim();
  if (
    trimmed.length > 512 ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\r\n\0]/.test(trimmed)
  ) {
    return "/perfil";
  }
  return trimmed;
}

export function encodeDraft(draft: OAuthDraft): string {
  return Buffer.from(JSON.stringify(draft), "utf8").toString("base64url");
}

/** Devolve `null` em vez de lançar: um rascunho estragado é um login falhado. */
export function decodeDraft(value: string | undefined): OAuthDraft | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8"),
    ) as Partial<OAuthDraft> | null;

    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.state !== "string" ||
      typeof parsed.verifier !== "string" ||
      parsed.state.length < 16 ||
      parsed.verifier.length < 32
    ) {
      return null;
    }

    return {
      state: parsed.state,
      verifier: parsed.verifier,
      returnTo: safeReturnTo(parsed.returnTo),
    };
  } catch {
    return null;
  }
}

/** Opções de cookie. Uma só definição para não haver duas verdades. */
export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/** Opções para expirar/apagar imediatamente uma cookie de autenticação. */
export function expiredCookieOptions() {
  return cookieOptions(0);
}
