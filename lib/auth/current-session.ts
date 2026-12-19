import type { NextRequest } from "next/server";
import { SESSION_COOKIE, hashSessionToken } from "@/lib/auth/tokens";
import type { IdentityStore } from "@/lib/auth/identity-store";
import type { AuthSessionRecord } from "@/lib/auth/identities";
import { isStepUpFresh } from "@/lib/auth/step-up";

/** Sessão atual pela cookie da requisição, sem exigir que esteja recente. */
export async function getCurrentSession(
  request: NextRequest,
  identityStore: IdentityStore,
): Promise<AuthSessionRecord | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    return await identityStore.findSession(hashSessionToken(token));
  } catch {
    return null;
  }
}

/** Sessão atual só se existir e foi autenticada nos últimos 15 minutos. */
export async function requireRecentSession(
  request: NextRequest,
  identityStore: IdentityStore,
): Promise<AuthSessionRecord | null> {
  const session = await getCurrentSession(request, identityStore);
  return session && isStepUpFresh(session) ? session : null;
}
