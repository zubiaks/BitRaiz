/**
 * BitRaiz
 *
 * Cliente mínimo da API do Google OAuth: trocar um código de autorização por
 * um perfil. Nada mais.
 *
 * Os pedidos são para o Google (um para o token, outro para o userinfo). O
 * `client_secret` nunca sai daqui para o browser.
 *
 * Dependências:
 * - lib/auth/types
 * - lib/site
 *
 * Utilizado por:
 * - app/api/auth/callback/google/route.ts
 */

import "server-only";

import type { GithubProfile } from "@/lib/auth/types";
import { getSiteUrl } from "@/lib/site";

const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const FETCH_TIMEOUT_MS = 8000;

export const GOOGLE_SCOPE = "openid email profile";

export type GoogleConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

/**
 * Lê a configuração. Devolve `null` em vez de lançar: um site sem OAuth
 * configurado continua a funcionar, só não tem `/entrar` com Google.
 */
export function googleConfig(): GoogleConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const explicitRedirect = process.env.GOOGLE_REDIRECT_URI?.trim();

  return {
    clientId,
    clientSecret,
    redirectUri: explicitRedirect || `${getSiteUrl()}/api/auth/callback/google`,
  };
}

/** URL de autorização com PKCE. */
export function authorizeUrl(
  config: GoogleConfig,
  state: string,
  challenge: string,
): string {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("scope", GOOGLE_SCOPE);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  return url.toString();
}

type TokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

/** Troca o código por um token de acesso. `null` se o Google recusar. */
export async function exchangeCode(
  config: GoogleConfig,
  code: string,
  verifier: string,
): Promise<string | null> {
  try {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.redirectUri,
        code_verifier: verifier,
        grant_type: "authorization_code",
      }).toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as TokenResponse;
    if (!payload.access_token || typeof payload.access_token !== "string") {
      return null;
    }
    return payload.access_token;
  } catch {
    return null;
  }
}

type GoogleUser = {
  id?: string;
  email?: string | null;
  verified_email?: boolean;
  name?: string | null;
  picture?: string | null;
};

/**
 * Perfil normalizado. O e-mail só é usado se for **verificado** pelo Google.
 */
export async function fetchProfile(
  accessToken: string,
): Promise<GithubProfile | null> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
  };

  try {
    const userResponse = await fetch(USERINFO_URL, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!userResponse.ok) return null;

    const user = (await userResponse.json()) as GoogleUser;
    if (!user.id) return null;

    // Só aceita e-mails verificados pelo Google.
    const email = user.verified_email && user.email ? user.email.trim() : null;

    const handle = user.email
      ? user.email.split("@")[0]
      : `google-${user.id.slice(0, 8)}`;

    return {
      providerId: user.id,
      handle,
      displayName: user.name?.trim() || handle,
      email,
      avatarUrl: user.picture?.trim() || null,
    };
  } catch {
    return null;
  }
}
