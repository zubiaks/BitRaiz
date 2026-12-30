/**
 * BitRaiz — fim do login com GitHub.
 *
 * Verifica o `state` contra o rascunho da cookie, troca o código por um token
 * com o `verifier` do PKCE, lê o perfil e resolve o resultado com a máquina
 * de estados (`resolveAuthOrLink`). O que não pode entrar (identidade de
 * outro utilizador, ou identidade nova que precisa de confirmação) é devolvido
 * para `/entrar` ou para a página de ligação, com um código curto — nunca com
 * a mensagem do GitHub.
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
import {
  authEnabled,
  currentUser,
  getAuthStore,
  getIdentityStore,
  startSession,
} from "@/lib/auth";
import { resolveAuthOrLink } from "@/lib/auth/resolve";
import { pruneExpiredData } from "@/lib/auth/prune";
import { recordAuditSafely } from "@/lib/admin/audit";
import type { LinkResolution } from "@/lib/auth/identities";
import type { AuthProvider } from "@/lib/auth/types";
import { clientIp, getRateLimitStore, hashSecret } from "@/lib/auth/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GITHUB_PROVIDER: AuthProvider = "github";
const OAUTH_RATE_LIMIT = { windowSeconds: 15 * 60, limit: 10 };

async function checkOAuthRateLimit(ip: string): Promise<{
  allowed: boolean;
  retryAfterSeconds?: number;
}> {
  const store = await getRateLimitStore();
  const key = hashSecret(`oauth:github:callback:${ip}`);
  const count = await store.hit(key, OAUTH_RATE_LIMIT.windowSeconds);
  if (count > OAUTH_RATE_LIMIT.limit) {
    return { allowed: false, retryAfterSeconds: OAUTH_RATE_LIMIT.windowSeconds };
  }
  return { allowed: true };
}

function fail(origin: string, code: string) {
  const response = NextResponse.redirect(
    new URL(`/entrar?erro=${code}`, origin),
  );
  response.cookies.delete(OAUTH_COOKIE);
  return response;
}

function linkRedirect(
  origin: string,
  resolution: Extract<LinkResolution, { kind: "challenge_required" }>,
  returnTo?: string | null,
) {
  const response = NextResponse.redirect(
    new URL(
      `/entrar?estado=ligacao&desafio=${encodeURIComponent(
        resolution.challengeId,
      )}${returnTo ? `&voltar=${encodeURIComponent(returnTo)}` : ""}`,
      origin,
    ),
  );
  response.cookies.delete(OAUTH_COOKIE);
  // O token do desafio só vai numa cookie httpOnly: o browser o lê na página
  // de confirmação e nunca o vê no URL (que acaba em logs e histórico).
  response.cookies.set("bitraiz_desafio_token", resolution.challengeToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600,
  });
  return response;
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const params = request.nextUrl.searchParams;

  const config = githubConfig();
  if (!config || !authEnabled()) return fail(origin, "indisponivel");

  const rateLimit = await checkOAuthRateLimit(clientIp(request));
  if (!rateLimit.allowed) {
    const response = NextResponse.redirect(
      new URL(`/entrar?erro=muitos_pedidos`, origin),
    );
    response.cookies.delete(OAUTH_COOKIE);
    return response;
  }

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
    const identityStore = await getIdentityStore();
    const authStore = await getAuthStore();

    // Sessão atual, se existir — é isto que permite ligar uma identidade nova.
    const current = await currentUser();
    const currentUserId = current?.id ?? null;

    const resolution = await resolveAuthOrLink(identityStore, {
      provider: GITHUB_PROVIDER,
      providerSubject: profile.providerId,
      providerId: profile.providerId,
      email: profile.email,
      currentUserId,
      // Conta legada em `users` sem identidade (0009): entra nela, não cria
      // um utilizador órfão. E-mail já registado sem esta identidade → conflito.
      findUserByProvider: (provider, providerId) =>
        authStore.findUserByProvider(provider, providerId),
      findUserByEmail: (emailNormalized) =>
        authStore.findUserByEmail(emailNormalized),
    });

    switch (resolution.kind) {
      case "conflict":
        return fail(origin, "conflito");

      case "challenge_required":
        return linkRedirect(origin, resolution, draft.returnTo ?? null);

      case "signed_in": {
        const user = {
          id: resolution.userId,
          handle: profile.handle,
          displayName: profile.displayName,
          email: profile.email,
          avatarUrl: profile.avatarUrl,
          nick: null,
          createdAt: new Date().toISOString(),
          bio: null,
          signature: null,
          karma: 0,
          points: 0,
          provider: GITHUB_PROVIDER,
          providerId: profile.providerId,
        };

        const token = await startSession(user, resolution.identityId);

        const response = NextResponse.redirect(new URL(draft.returnTo, origin));
        response.cookies.set(
          SESSION_COOKIE,
          token,
          cookieOptions(SESSION_DAYS * 24 * 60 * 60),
        );
        response.cookies.delete(OAUTH_COOKIE);
        void pruneExpiredData();
        return response;
      }

      case "linked": {
        await recordAuditSafely({
          action: "identity.linked",
          actorId: resolution.userId,
          targetType: "identity",
          targetId: resolution.identityId,
          metadata: { provider: GITHUB_PROVIDER },
        });

        const user = {
          id: resolution.userId,
          handle: profile.handle,
          displayName: profile.displayName,
          email: profile.email,
          avatarUrl: profile.avatarUrl,
          nick: null,
          createdAt: new Date().toISOString(),
          bio: null,
          signature: null,
          karma: 0,
          points: 0,
          provider: GITHUB_PROVIDER,
          providerId: profile.providerId,
        };

        const token = await startSession(user, resolution.identityId);

        const response = NextResponse.redirect(new URL(draft.returnTo, origin));
        response.cookies.set(
          SESSION_COOKIE,
          token,
          cookieOptions(SESSION_DAYS * 24 * 60 * 60),
        );
        response.cookies.delete(OAUTH_COOKIE);
        void pruneExpiredData();
        return response;
      }
    }
  } catch {
    // Erro de base de dados: não é culpa de quem tentou entrar.
    return fail(origin, "guardar");
  }
}
