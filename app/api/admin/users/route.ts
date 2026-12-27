/**
 * BitRaiz — Gestão de utilizadores banidos (/api/admin/users).
 *
 * GET: lista utilizadores banidos.
 * POST: banir um utilizador (body: { userId, reason }).
 * DELETE: desbanir um utilizador (body: { userId }).
 *
 * Exige sessão válida e permissão `admin:manage_roles`.
 */
import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { banForumUser, getBannedUsers, unbanForumUser } from "@/lib/forum";
import { userCan } from "@/lib/forum/access";
import { recordAudit } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

async function requireAdmin() {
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
  if (!userCan(user, "admin:manage_roles")) {
    return {
      ok: false as const,
      res: NextResponse.json(
        { error: "Sem permissão para gerir utilizadores." },
        { status: 403, headers: NO_STORE_HEADERS },
      ),
    };
  }
  return { ok: true as const, user };
}

export async function GET() {
  const check = await requireAdmin();
  if (!check.ok) return check.res;

  try {
    const banned = await getBannedUsers();
    return NextResponse.json(
      { users: banned },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível carregar utilizadores banidos." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request: NextRequest) {
  const check = await requireAdmin();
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
  const userId =
    typeof payload.userId === "string" ? payload.userId.trim() : "";
  const reason =
    typeof payload.reason === "string"
      ? payload.reason.trim()
      : "Sem motivo especificado.";

  if (!userId) {
    return NextResponse.json(
      { error: "userId é obrigatório." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const result = await banForumUser(userId, reason, user.id);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    await recordAudit({
      action: "user.banned",
      actorId: user.id,
      actorRole: undefined,
      targetType: "user",
      targetId: userId,
      metadata: { reason },
    });

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível banir o utilizador." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const check = await requireAdmin();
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
  const userId =
    typeof payload.userId === "string" ? payload.userId.trim() : "";

  if (!userId) {
    return NextResponse.json(
      { error: "userId é obrigatório." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const result = await unbanForumUser(userId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    await recordAudit({
      action: "user.unbanned",
      actorId: user.id,
      actorRole: undefined,
      targetType: "user",
      targetId: userId,
      metadata: {},
    });

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível desbanir o utilizador." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
