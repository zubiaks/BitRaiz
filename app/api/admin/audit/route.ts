/**
 * BitRaiz — Rota protegida de consulta do registo de auditoria (/admin).
 */

import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { listAuditEntries } from "@/lib/admin/audit";
import { userCan } from "@/lib/forum/access";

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
  const limit = Number.isFinite(rawLimit) ? rawLimit : 50;

  const entries = listAuditEntries(limit);

  return NextResponse.json({
    count: entries.length,
    entries,
  });
}
