/**
 * BitRaiz
 *
 * Responsabilidade:
 * Cliente mínimo da API do GitHub: trocar um código de autorização por um
 * perfil. Nada mais — não lista repositórios, não lê organizações.
 *
 * Os dois pedidos são POST/GET para o GitHub (um para o token, outro para o
 * perfil). O `client_secret` nunca sai daqui para o browser, e o erro do
 * GitHub nunca é mostrado ao utilizador tal como vem: pode conter o segredo.
 *
 * Dependências:
 * - lib/auth/types
 * - lib/site
 *
 * Utilizado por:
 * - app/api/auth/callback/github/route.ts
 */

import "server-only";

import type { GithubProfile } from "@/lib/auth/types";
import { getSiteUrl } from "@/lib/site";

const AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const TOKEN_URL = "https://github.com/login/oauth/access_token";
const USER_URL = "https://api.github.com/user";
const EMAILS_URL = "https://api.github.com/user/emails";
const FETCH_TIMEOUT_MS = 8000;

export const GITHUB_SCOPE = "read:user user:email";

export type GithubConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

/**
 * Lê a configuração. Devolve `null` em vez de lançar: um site sem OAuth
 * configurado continua a funcionar, só não tem `/entrar`.
 */
export function githubConfig(): GithubConfig | null {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const explicitRedirect = process.env.GITHUB_REDIRECT_URI?.trim();

  return {
    clientId,
    clientSecret,
    redirectUri: explicitRedirect || `${getSiteUrl()}/api/auth/callback/github`,
  };
}

/** URL de autorização com PKCE. */
export function authorizeUrl(
  config: GithubConfig,
  state: string,
  challenge: string,
): string {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("scope", GITHUB_SCOPE);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

type TokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

/** Troca o código por um token de acesso. `null` se o GitHub recusar. */
export async function exchangeCode(
  config: GithubConfig,
  code: string,
  verifier: string,
): Promise<string | null> {
  try {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.redirectUri,
        code_verifier: verifier,
      }),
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

type GithubUser = {
  id?: number;
  login?: string;
  name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
};

type GithubEmail = {
  email?: string;
  primary?: boolean;
  verified?: boolean;
  visibility?: string | null;
};

/**
 * Perfil normalizado. O e-mail só é usado se for **verificado** — publicar um
 * e-mail não verificado é enviar correio para o endereço de outra pessoa.
 */
export async function fetchProfile(
  accessToken: string,
): Promise<GithubProfile | null> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "BitRaiz",
  };

  try {
    const userResponse = await fetch(USER_URL, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!userResponse.ok) return null;

    const user = (await userResponse.json()) as GithubUser;
    if (!user.id || !user.login) return null;

    let email = user.email?.trim() || null;

    if (!email) {
      const emailResponse = await fetch(EMAILS_URL, {
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (emailResponse.ok) {
        const emails = (await emailResponse.json()) as GithubEmail[];
        const verified = emails.filter(
          (entry) =>
            entry.verified &&
            typeof entry.email === "string" &&
            entry.email.trim(),
        );
        email =
          verified.find((entry) => entry.primary)?.email?.trim() ??
          verified[0]?.email?.trim() ??
          null;
      }
    }

    return {
      providerId: String(user.id),
      handle: user.login.trim(),
      displayName: user.name?.trim() || user.login.trim(),
      email,
      avatarUrl: user.avatar_url?.trim() || null,
    };
  } catch {
    return null;
  }
}
