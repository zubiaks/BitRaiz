/**
 * BitRaiz — exportação de dados da conta (JSON).
 *
 * GET autenticado e com step-up: devolve um snapshot da conta do utilizador
 * sem segredos nem hashes. A resposta inclui perfil, identidades ligadas,
 * sessões ativas, eventos de auditoria relevantes e contribuições associadas.
 *
 * Não devolve: tokens de sessão, hashes de desafios, códigos de recuperação,
 * chaves públicas WebAuthn, nem metadados de auditoria sensíveis.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, hashSessionToken } from "@/lib/auth/tokens";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { reauthRequiredResponse } from "@/lib/auth/step-up-response";
import { getAuditStore } from "@/lib/admin/audit";
import { getPostgresDialect } from "@/lib/db/postgres";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    {
      error: "sem-sessao",
      message: "Inicia sessão para exportar os teus dados.",
    },
    { status: 401 },
  );
}

export async function GET(request: NextRequest) {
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
    const session = await requireRecentSession(request, identityStore);
    if (!session) return reauthRequiredResponse();

    // ── 1. Perfil do utilizador (sem segredos)
    const profile = {
      id: user.id,
      handle: user.handle,
      displayName: user.displayName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    };

    // ── 2. Identidades ligadas (sem password_hash nem segredos)
    const identities = await identityStore.listIdentitiesForUser(user.id);
    const identitiesData = identities.map((ident) => ({
      id: ident.id,
      provider: ident.provider,
      emailNormalized: ident.emailNormalized ?? null,
      verifiedAt: ident.verifiedAt ?? null,
      lastUsedAt: ident.lastUsedAt ?? null,
    }));

    // ── 3. Sessões ativas (sem token_hash, sem IP nem user agent)
    const sessions = await identityStore.listSessionsForUser(user.id);
    const currentSessionId = currentHash
      ? (await identityStore.findSession(currentHash))?.id
      : null;
    const sessionsData = sessions.map((sess) => ({
      id: sess.id,
      authMethod: sess.authMethod,
      createdAt: sess.createdAt,
      lastSeenAt: sess.lastSeenAt,
      expiresAt: sess.expiresAt,
      isCurrent: sess.id === currentSessionId,
    }));

    // ── 4. Eventos de auditoria do utilizador (sem metadados sensíveis)
    const auditStore = await getAuditStore();
    const auditEvents = await auditStore.list({
      actorId: user.id,
      limit: 100,
    });
    const auditData = auditEvents.map((event) => ({
      id: event.id,
      action: event.action,
      targetType: event.targetType,
      targetId: event.targetId,
      createdAt: event.createdAt,
    }));

    // ── 5. Contribuições associadas ao utilizador (sem e-mail nem corpo)
    const dialect = await getPostgresDialect();
    const { rows: contributionRows } = await dialect.query(
      `select id, type, status, target, title, created_at
         from contributions
        where user_id = $1
        order by created_at desc`,
      [user.id],
    );
    const contributionsData = contributionRows.map((row) => ({
      id: String(row.id),
      type: String(row.type),
      status: String(row.status),
      target: String(row.target ?? ""),
      title: String(row.title),
      createdAt: String(row.created_at),
    }));

    const exportData = {
      exportedAt: new Date().toISOString(),
      profile,
      identities: identitiesData,
      sessions: sessionsData,
      audit: auditData,
      contributions: contributionsData,
    };

    return NextResponse.json(exportData, {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="bitraiz-export-${user.handle}-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Não foi possível exportar os teus dados." },
      { status: 500 },
    );
  }
}
