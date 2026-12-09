/**
 * BitRaiz — fim do login com GitHub.
 *
 * Verifica o `state` contra o rascunho da cookie, troca o código por um token
 * com o `verifier` do PKCE, lê o perfil, cria ou atualiza a conta e abre a
 * sessão.
 *
 * Tudo o que falha volta para `/entrar` com um código de erro curto — nunca
 * com a mensagem do GitHub, que pode conter o segredo.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  OAUTH_COOKIE,
  SESSION_COOKIE,
  SESSION_DAYS,
  cookieOptions,
  decodeDraft,
  safeEqual,
} from "@/lib/auth/tokens";
import { exchangeCode, fetchProfile, githubConfig } from "@/lib/auth/github";
import { authEnabled, getAuthStore, newUserId, startSession } from "@/lib/auth";
import type { StoredUser } from "@/lib/auth/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(origin: string, code: string) {
  const response = NextResponse.redirect(
    new URL(`/entrar?erro=${code}`, origin),
  );
  response.cookies.delete(OAUTH_COOKIE);
  return response;
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const params = request.nextUrl.searchParams;

  const config = githubConfig();
  if (!config || !authEnabled()) return fail(origin, "indisponivel");

  // O utilizador recusou a autorização no GitHub.
  if (params.get("error")) return fail(origin, "recusado");

  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state) return fail(origin, "invalido");

  const draft = decodeDraft(request.cookies.get(OAUTH_COOKIE)?.value);
  if (!draft) return fail(origin, "expirado");

  // O `state` do GitHub tem de ser o que este browser pediu.
  if (!safeEqual(state, draft.state)) return fail(origin, "invalido");

  const accessToken = await exchangeCode(config, code, draft.verifier);
  if (!accessToken) return fail(origin, "troca");

  const profile = await fetchProfile(accessToken);
  if (!profile) return fail(origin, "perfil");

  try {
    const store = await getAuthStore();

    const candidate: StoredUser = {
      id: newUserId(),
      handle: profile.handle,
      displayName: profile.displayName,
      email: profile.email,
      avatarUrl: profile.avatarUrl,
      createdAt: new Date().toISOString(),
      provider: "github",
      providerId: profile.providerId,
    };

    const user = await store.upsertUser(candidate);
    const token = await startSession(user);

    const response = NextResponse.redirect(new URL(draft.returnTo, origin));
    response.cookies.set(
      SESSION_COOKIE,
      token,
      cookieOptions(SESSION_DAYS * 24 * 60 * 60),
    );
    response.cookies.delete(OAUTH_COOKIE);
    return response;
  } catch {
    // Erro de base de dados: não é culpa de quem tentou entrar.
    return fail(origin, "guardar");
  }
}
