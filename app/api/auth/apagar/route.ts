/**
 * BitRaiz — apagar a conta.
 *
 * POST e não DELETE por uma razão de browser: um formulário HTML só sabe
 * fazer GET e POST, e apagar a conta tem de funcionar sem JavaScript.
 *
 * Exige o nome de utilizador escrito à mão no corpo. Não é teatro: é a
 * diferença entre um clique acidental e uma decisão. A rota compara-o com o
 * `handle` da sessão e recusa se não bater certo.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, cookieOptions } from "@/lib/auth/tokens";
import {
  authEnabled,
  currentUser,
  eraseCurrentAccount,
  getIdentityStore,
} from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { recordAuditSafely } from "@/lib/admin/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;

  if (!authEnabled()) {
    return NextResponse.redirect(
      new URL("/entrar?erro=indisponivel", origin),
      303,
    );
  }

  const user = await currentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/entrar?erro=invalido", origin), 303);
  }

  const form = await request.formData();
  const typed = String(form.get("handle") ?? "").trim();

  if (typed.toLowerCase() !== user.handle.toLowerCase()) {
    return NextResponse.redirect(
      new URL("/perfil?erro=confirmacao", origin),
      303,
    );
  }

  try {
    const identityStore = await getIdentityStore();
    const session = await requireRecentSession(request, identityStore);
    if (!session) {
      return NextResponse.redirect(new URL("/perfil?erro=reauth", origin), 303);
    }

    const erased = await eraseCurrentAccount(user.id);
    await recordAuditSafely({
      action: "account.erased",
      actorId: user.id,
      targetType: "account",
      targetId: user.id,
      metadata: {
        identitiesDeleted: erased.identitiesDeleted,
        authSessionsRevoked: erased.authSessionsRevoked,
        threadsAnonymised: erased.threadsAnonymised,
        repliesAnonymised: erased.repliesAnonymised,
        contributionsAnonymised: erased.contributionsAnonymised,
        mediaFilesDeleted: erased.mediaFilesDeleted,
        mediaUploadsDeleted: erased.mediaUploadsDeleted,
      },
    });
  } catch {
    return NextResponse.redirect(new URL("/perfil?erro=apagar", origin), 303);
  }

  const response = NextResponse.redirect(
    new URL("/?conta=apagada", origin),
    303,
  );
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
