/**
 * BitRaiz — terminar sessão.
 *
 * POST e não GET: um link que termina sessão pode ser disparado por uma imagem
 * numa página qualquer. Um formulário com `POST` não.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, cookieOptions } from "@/lib/auth/tokens";
import { authEnabled, endSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (token && authEnabled()) {
    try {
      await endSession(token);
    } catch {
      // A cookie sai de qualquer forma: terminar sessão nunca pode falhar
      // para quem o pede. A linha órfã na tabela expira sozinha.
    }
  }

  const response = NextResponse.redirect(new URL("/", origin), 303);
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
