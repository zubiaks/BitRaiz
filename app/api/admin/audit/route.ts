/**
 * BitRaiz — Rota protegida de consulta do registo de auditoria (/admin).
 */

import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getAuditStore } from "@/lib/admin/audit";
import { userCan } from "@/lib/forum/access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401 },
    );
  }

  if (!userCan(user, "admin:view_audit")) {
    return NextResponse.json(
      { error: "Sem permissão para consultar a auditoria." },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(request.url);
  const rawLimit = Number(searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(1, Math.trunc(rawLimit)), 200)
    : 50;
  const rawOffset = Number(searchParams.get("offset") ?? "0");
  const offset = Number.isFinite(rawOffset)
    ? Math.max(0, Math.trunc(rawOffset))
    : 0;

  try {
    const store = await getAuditStore();
    const entries = await store.list({
      actorId: searchParams.get("actor_id") ?? undefined,
      targetType: searchParams.get("target_type") ?? undefined,
      targetId: searchParams.get("target_id") ?? undefined,
      action: searchParams.get("action") ?? undefined,
      limit,
      offset,
    });

    return NextResponse.json({
      count: entries.length,
      entries,
      limit,
      offset,
    });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível carregar o registo de auditoria." },
      { status: 500 },
    );
  }
}
