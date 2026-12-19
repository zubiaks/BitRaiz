/**
 * BitRaiz — terminar sessão.
 *
 * POST e não GET: um link que termina sessão pode ser disparado por uma imagem
 * numa página qualquer. Um formulário com `POST` não.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  cookieOptions,
  hashSessionToken,
} from "@/lib/auth/tokens";
import { authEnabled, endSession, getIdentityStore } from "@/lib/auth";
import { recordAuditSafely } from "@/lib/admin/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (token && authEnabled()) {
    try {
      const identityStore = await getIdentityStore();
      const current = await identityStore.findSession(hashSessionToken(token));
      await endSession(token);
      if (current) {
        await recordAuditSafely({
          action: "session.revoked",
          actorId: current.userId,
          targetType: "session",
          targetId: current.id,
          metadata: { authMethod: current.authMethod },
        });
      }
    } catch {
      // A cookie sai de qualquer forma: terminar sessão nunca pode falhar.
    }
  }

  const response = NextResponse.redirect(new URL("/", origin), 303);
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
