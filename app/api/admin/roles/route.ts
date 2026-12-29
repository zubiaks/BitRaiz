import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { userCan } from "@/lib/forum/access";
import { getPostgresDialect } from "@/lib/db/postgres";
import { USER_ROLES } from "@/lib/auth/permissions";
import { getAuditStore, createAuditEvent } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user || !userCan(user, "admin:manage_roles")) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const db = await getPostgresDialect();
  const { rows } = await db.query(
    `select id, handle, nick, display_name, email, avatar_url, role, created_at from users order by created_at desc limit 200`,
  );

  return NextResponse.json({
    roles: USER_ROLES,
    users: rows.map((r: Record<string, unknown>) => ({
      id: String(r.id),
      handle: String(r.handle),
      nick: r.nick ? String(r.nick) : null,
      displayName: String(r.display_name),
      email: r.email ? String(r.email) : null,
      avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
      role: String(r.role ?? "member"),
      createdAt: String(r.created_at),
    })),
  });
}

export async function PATCH(request: Request) {
  const user = await currentUser();
  if (!user || !userCan(user, "admin:manage_roles")) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const targetUserId =
    typeof body.userId === "string" ? body.userId.trim() : "";
  const newRole = typeof body.role === "string" ? body.role.trim() : "";

  if (
    !targetUserId ||
    !USER_ROLES.includes(newRole as (typeof USER_ROLES)[number])
  ) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const db = await getPostgresDialect();

  // Get current role of target
  const { rows: currentRows } = await db.query(
    `select role from users where id = $1 limit 1`,
    [targetUserId],
  );
  if (currentRows.length === 0) {
    return NextResponse.json(
      { error: "Utilizador não encontrado." },
      { status: 404 },
    );
  }
  const currentRole = String(currentRows[0].role ?? "member");

  // Prevent self-demotion
  if (targetUserId === user.id && newRole !== "admin") {
    return NextResponse.json(
      { error: "Não podes remover o teu próprio papel de admin." },
      { status: 400 },
    );
  }

  // Check permission to manage this role change
  const actorRole = (user as { role?: unknown }).role ?? "member";
  // Resolve admin from env
  const isAdmin = userCan(user, "admin:manage_roles");
  if (!isAdmin) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  await db.query(`update users set role = $1 where id = $2`, [
    newRole,
    targetUserId,
  ]);

  // Audit
  try {
    const auditStore = await getAuditStore();
    await auditStore.write(
      createAuditEvent({
        actorId: user.id,
        actorRole: "admin",
        action: "role.updated",
        targetType: "user",
        targetId: targetUserId,
        metadata: { from: currentRole, to: newRole },
      }),
    );
  } catch {
    // audit is best-effort
  }

  return NextResponse.json({ ok: true, userId: targetUserId, role: newRole });
}
