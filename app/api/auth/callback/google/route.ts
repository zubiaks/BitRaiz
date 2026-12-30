/**
 * BitRaiz — fim do login com Google (Gmail).
 *
 * Verifica o `state` contra o rascunho da cookie, troca o código por um token
 * com o `verifier` do PKCE, lê o perfil e resolve o resultado com a máquina
 * de estados (`resolveAuthOrLink`).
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
import { exchangeCode, fetchProfile, googleConfig } from "@/lib/auth/google";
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

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GOOGLE_PROVIDER: AuthProvider = "google";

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

  const config = googleConfig();
  if (!config || !authEnabled()) return fail(origin, "indisponivel");

  if (params.get("error")) return fail(origin, "recusado");

  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state) return fail(origin, "invalido");

  const draft = decodeDraft(request.cookies.get(OAUTH_COOKIE)?.value);
  if (!draft) return fail(origin, "expirado");

  if (!safeEqual(state, draft.state)) return fail(origin, "invalido");

  const accessToken = await exchangeCode(config, code, draft.verifier);
  if (!accessToken) return fail(origin, "troca");

  const profile = await fetchProfile(accessToken);
  if (!profile) return fail(origin, "perfil");

  try {
    const identityStore = await getIdentityStore();
    const authStore = await getAuthStore();

    const current = await currentUser();
    const currentUserId = current?.id ?? null;

    const resolution = await resolveAuthOrLink(identityStore, {
      provider: GOOGLE_PROVIDER,
      providerSubject: profile.providerId,
      providerId: profile.providerId,
      email: profile.email,
      currentUserId,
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
          provider: GOOGLE_PROVIDER,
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
          metadata: { provider: GOOGLE_PROVIDER },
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
          provider: GOOGLE_PROVIDER,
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
    return fail(origin, "guardar");
  }
}
