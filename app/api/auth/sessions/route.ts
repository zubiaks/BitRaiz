/**
 * BitRaiz — sessões ativas do utilizador.
 *
 * GET lista as sessões (sem o token, que nunca devolvemos a JavaScript);
 * DELETE revoga uma por id. O `id` vem do mapa server-side: o navegador nunca
 * vende o hash do token para quem o escolhe para revogar.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, hashSessionToken } from "@/lib/auth/tokens";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { reauthRequiredResponse } from "@/lib/auth/step-up-response";
import { recordAuditSafely } from "@/lib/admin/audit";
import { sendSecurityAlertEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    { error: "sem-sessao", message: "Inicia sessão para ver as tuas sessões." },
    { status: 401 },
  );
}

export async function GET() {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "indisponivel", message: "Autenticação não configurada." },
      { status: 503 },
    );
  }

  const user = await currentUser();
  if (!user) return unauthorized();

  try {
    const jar = await cookies();
    const currentToken = jar.get(SESSION_COOKIE)?.value;
    const currentHash = currentToken ? hashSessionToken(currentToken) : null;

    const identityStore = await getIdentityStore();
    const sessions = await identityStore.listSessionsForUser(user.id);

    // A sessão atual é identificada pelo hash do token, não por um id do
    // navegador: o id é opaco e não revela nada sobre a sessão.
    const currentSessionId = currentHash
      ? (await identityStore.findSession(currentHash))?.id
      : null;

    const data = sessions.map((session) => ({
      id: session.id,
      authMethod: session.authMethod,
      createdAt: session.createdAt,
      lastSeenAt: session.lastSeenAt,
      expiresAt: session.expiresAt,
      isCurrent: session.id === currentSessionId,
    }));

    return NextResponse.json({ sessions: data });
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Não foi possível carregar as sessões." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "indisponivel", message: "Autenticação não configurada." },
      { status: 503 },
    );
  }

  const user = await currentUser();
  if (!user) return unauthorized();

  const url = new URL(request.url);
  const sessionId = url.searchParams.get("id")?.trim() ?? "";
  const revokeAll =
    url.searchParams.get("all") === "1" ||
    url.searchParams.get("revokeAll") === "1";

  if (!sessionId && !revokeAll) {
    return NextResponse.json(
      { error: "invalido", message: "Falta o id da sessão." },
      { status: 400 },
    );
  }

  try {
    const identityStore = await getIdentityStore();

    if (revokeAll) {
      const session = await requireRecentSession(request, identityStore);
      if (!session) return reauthRequiredResponse();

      const count = await identityStore.deleteSessionsForUser(user.id);
      await recordAuditSafely({
        action: "session.revoked_all",
        actorId: user.id,
        targetType: "account",
        targetId: user.id,
        metadata: { count },
      });

      // Alerta de segurança: todas as sessões revogadas.
      void sendSecurityAlertEmail({
        to: user.email ?? "",
        event: "sessoes_revogadas",
        handle: user.handle,
        detail: `Foram revogadas ${count} sessão(ões).`,
      }).catch(() => {});

      const response = NextResponse.json({
        revoked: true,
        revokedAll: true,
        count,
      });
      response.cookies.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
      return response;
    }

    const sessions = await identityStore.listSessionsForUser(user.id);
    const target = sessions.find((session) => session.id === sessionId);

    if (!target) {
      return NextResponse.json(
        { error: "nao_encontrada", message: "Sessão não encontrada." },
        { status: 404 },
      );
    }

    await identityStore.deleteSessionById(sessionId);
    await recordAuditSafely({
      action: "session.revoked",
      actorId: user.id,
      targetType: "session",
      targetId: sessionId,
      metadata: { authMethod: target.authMethod },
    });

    const jar = await cookies();
    const currentToken = jar.get(SESSION_COOKIE)?.value;
    const currentHash = currentToken ? hashSessionToken(currentToken) : null;
    const currentSessionId = currentHash
      ? (await identityStore.findSession(currentHash))?.id
      : null;
    const isCurrent = sessionId === currentSessionId;

    const response = NextResponse.json({ revoked: true, sessionId });
    if (isCurrent) {
      response.cookies.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
    }
    return response;
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Não foi possível terminar a sessão." },
      { status: 500 },
    );
  }
}
