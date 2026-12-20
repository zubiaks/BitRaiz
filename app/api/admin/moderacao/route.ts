/**
 * BitRaiz — Rota de moderação assistida (/api/admin/moderacao).
 *
 * Listagem, resolução e ações sobre denúncias e conteúdos do fórum.
 * Exige sessão válida e permissão de moderação (`forum:moderate`).
 * Todas as respostas levam `Cache-Control: no-store`.
 */

import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { recordAudit } from "@/lib/admin/audit";
import { getForumNotifications } from "@/lib/forum";
import { userCan } from "@/lib/forum/access";
import {
  hideForumReply,
  restoreForumReply,
  toggleForumThreadLocked,
} from "@/lib/forum";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const ACTIONS: readonly string[] = [
  "lock_thread",
  "unlock_thread",
  "hide_reply",
  "restore_reply",
];

function isReportStatus(
  value: unknown,
): value is "open" | "resolved" | "dismissed" {
  return value === "open" || value === "resolved" || value === "dismissed";
}

function safeLimit(value: string | null): number {
  const parsed = Number(value ?? "50");
  if (!Number.isFinite(parsed)) return 50;
  return Math.min(200, Math.max(1, Math.trunc(parsed)));
}

function safeOffset(value: string | null): number {
  const parsed = Number(value ?? "0");
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.trunc(parsed));
}

async function requireModerator() {
  const user = await currentUser();
  if (!user) {
    return {
      ok: false as const,
      res: NextResponse.json(
        { error: "Autenticação obrigatória." },
        { status: 401, headers: NO_STORE_HEADERS },
      ),
    };
  }
  if (!userCan(user, "forum:moderate")) {
    return {
      ok: false as const,
      res: NextResponse.json(
        { error: "Sem permissão para moderação do fórum." },
        { status: 403, headers: NO_STORE_HEADERS },
      ),
    };
  }
  return { ok: true as const, user };
}

export async function GET(request: NextRequest) {
  const check = await requireModerator();
  if (!check.ok) return check.res;

  const { searchParams } = new URL(request.url);
  const rawStatus = searchParams.get("status");
  const status = isReportStatus(rawStatus) ? rawStatus : undefined;
  const limit = safeLimit(searchParams.get("limit"));
  const offset = safeOffset(searchParams.get("offset"));

  try {
    const store = await getForumNotifications();
    const all = await store.listReports();
    const filtered = status ? all.filter((r) => r.status === status) : all;
    const page = filtered.slice(offset, offset + limit);

    const counts = all.reduce(
      (acc, r) => {
        acc[r.status] += 1;
        return acc;
      },
      { open: 0, resolved: 0, dismissed: 0 },
    );

    return NextResponse.json(
      { reports: page, total: filtered.length, counts },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível carregar as denúncias." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const check = await requireModerator();
  if (!check.ok) return check.res;
  const user = check.user;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { error: "JSON inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return NextResponse.json(
      { error: "Corpo inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const payload = raw as Record<string, unknown>;
  const reportId =
    typeof payload.reportId === "string" ? payload.reportId.trim() : "";
  const rawResolution =
    typeof payload.resolution === "string" ? payload.resolution : undefined;

  if (!reportId) {
    return NextResponse.json(
      { error: "reportId é obrigatório." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (!isReportStatus(rawResolution)) {
    return NextResponse.json(
      { error: "resolution deve ser 'resolved' ou 'dismissed'." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  const resolution = rawResolution;

  try {
    const store = await getForumNotifications();
    const result = await store.updateReport(reportId, {
      status: resolution,
      resolvedBy: user.id,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    await recordAudit({
      action:
        resolution === "resolved"
          ? "forum.report_resolved"
          : "forum.report_dismissed",
      actorId: user.id,
      actorRole: undefined,
      targetType: "forum_report",
      targetId: reportId,
      metadata: { resolution },
    });

    return NextResponse.json(
      { ok: true, report: result.report },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível atualizar a denúncia." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request: NextRequest) {
  const check = await requireModerator();
  if (!check.ok) return check.res;
  const user = check.user;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { error: "JSON inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return NextResponse.json(
      { error: "Corpo inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const payload = raw as Record<string, unknown>;
  const rawAction =
    typeof payload.action === "string" ? payload.action : undefined;
  const threadSlug =
    typeof payload.threadSlug === "string" ? payload.threadSlug.trim() : "";
  const replyId =
    typeof payload.replyId === "string" ? payload.replyId.trim() : undefined;
  const resolveReport = payload.resolveReport === true;
  const reportId =
    typeof payload.reportId === "string" ? payload.reportId.trim() : undefined;

  if (!ACTIONS.includes(rawAction ?? "")) {
    return NextResponse.json(
      { error: "action inválida." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  const action = rawAction as
    "lock_thread" | "unlock_thread" | "hide_reply" | "restore_reply";

  if (!threadSlug) {
    return NextResponse.json(
      { error: "threadSlug é obrigatório." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if ((action === "hide_reply" || action === "restore_reply") && !replyId) {
    return NextResponse.json(
      { error: "replyId é obrigatório para esta ação." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    let state: { locked?: boolean; hidden?: boolean };
    let auditAction:
      "forum.thread_locked" | "forum.reply_hidden" | "forum.reply_restored";

    if (action === "lock_thread" || action === "unlock_thread") {
      const thread = await toggleForumThreadLocked(threadSlug);
      if (!thread) {
        return NextResponse.json(
          { error: "Tópico não encontrado." },
          { status: 404, headers: NO_STORE_HEADERS },
        );
      }
      state = { locked: Boolean(thread.locked) };
      auditAction = "forum.thread_locked";
    } else if (action === "hide_reply") {
      const thread = await hideForumReply(threadSlug, replyId!);
      if (!thread) {
        return NextResponse.json(
          { error: "Tópico ou resposta não encontrado." },
          { status: 404, headers: NO_STORE_HEADERS },
        );
      }
      state = { hidden: true };
      auditAction = "forum.reply_hidden";
    } else {
      const thread = await restoreForumReply(threadSlug, replyId!);
      if (!thread) {
        return NextResponse.json(
          { error: "Tópico ou resposta não encontrado." },
          { status: 404, headers: NO_STORE_HEADERS },
        );
      }
      state = { hidden: false };
      auditAction = "forum.reply_restored";
    }

    if (
      reportId &&
      resolveReport &&
      (action === "hide_reply" || action === "lock_thread")
    ) {
      const store = await getForumNotifications();
      await store.updateReport(reportId, {
        status: "resolved",
        resolvedBy: user.id,
      });
    }

    await recordAudit({
      action: auditAction,
      actorId: user.id,
      actorRole: undefined,
      targetType: action.includes("thread") ? "thread" : "forum_report",
      targetId: threadSlug,
      metadata: {
        threadSlug,
        ...(replyId ? { replyId } : {}),
        ...(reportId ? { reportId } : {}),
        ...(state.hidden !== undefined ? { hidden: state.hidden } : {}),
      },
    });

    return NextResponse.json(
      { ok: true, state },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível executar a ação de moderação." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
