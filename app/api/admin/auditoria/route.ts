/**
 * BitRaiz — Rota protegida de consulta e exportação do registo de auditoria (/admin).
 */

import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getAuditStore } from "@/lib/admin/audit";
import { userCan } from "@/lib/forum/access";

const ALLOWED_EXPORT_FIELDS = [
  "id",
  "action",
  "actorUserId",
  "targetType",
  "targetId",
  "threadSlug",
  "replyId",
  "resolution",
  "reasonCode",
  "createdAt",
] as const;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export const dynamic = "force-dynamic";

function sanitizeExportEntry(event: {
  id: string;
  action: string;
  actorId: string;
  actorRole: string | null;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  requestId: string | null;
  ipHash: string | null;
  createdAt: string;
}) {
  const m = event.metadata ?? {};
  const row: Record<string, unknown> = {
    id: event.id,
    action: event.action,
    actorUserId: event.actorId,
    targetType: event.targetType,
    targetId: event.targetId,
    threadSlug: m.threadSlug ?? null,
    replyId: m.replyId ?? null,
    resolution: m.resolution ?? null,
    reasonCode: m.reasonCode ?? null,
    createdAt: event.createdAt,
  };
  return row;
}

function toCSV(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = ALLOWED_EXPORT_FIELDS.join(",");
  const lines = rows.map((row) =>
    ALLOWED_EXPORT_FIELDS.map((field) => {
      const value = row[field];
      const str = value == null ? "" : String(value);
      // Escape CSV: wrap in quotes if contains comma, quote, or newline
      if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
      return str;
    }).join(","),
  );
  return [headers, ...lines].join("\n");
}

function toJSONL(rows: Record<string, unknown>[]): string {
  return rows.map((row) => JSON.stringify(row)).join("\n");
}

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  if (!userCan(user, "admin:view_audit")) {
    return NextResponse.json(
      { error: "Sem permissão para consultar a auditoria." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format");
  const rawLimit = Number(searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(1, Math.trunc(rawLimit)), 1000)
    : 50;
  const rawOffset = Number(searchParams.get("offset") ?? "0");
  const offset = Number.isFinite(rawOffset)
    ? Math.max(0, Math.trunc(rawOffset))
    : 0;

  const filter = {
    actorId: searchParams.get("actorUserId") ?? undefined,
    targetType: searchParams.get("targetType") ?? undefined,
    targetId: searchParams.get("targetId") ?? undefined,
    action: searchParams.get("action") ?? undefined,
    threadSlug: searchParams.get("threadSlug") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
    limit,
    offset,
  };

  try {
    const store = await getAuditStore();
    const entries = await store.list(filter);

    // Exportação: CSV ou JSONL com campos permitidos apenas (sem PII)
    if (format === "csv" || format === "jsonl") {
      const rows = entries.map(sanitizeExportEntry);
      const content = format === "csv" ? toCSV(rows) : toJSONL(rows);
      const ext = format === "csv" ? "csv" : "jsonl";
      const mime = format === "csv" ? "text/csv" : "application/jsonl";

      return new NextResponse(content, {
        status: 200,
        headers: {
          "Content-Type": `${mime}; charset=utf-8`,
          "Content-Disposition": `attachment; filename="auditoria-${new Date().toISOString().slice(0, 10)}.${ext}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      {
        count: entries.length,
        entries,
        limit,
        offset,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível carregar o registo de auditoria." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
