/**
 * BitRaiz — Gestão de prefixos do fórum (/api/admin/prefixes).
 *
 * GET: lista prefixos.
 * POST: criar prefixo (body: { id, slug, label, colorToken, displayOrder, isStaffOnly }).
 * PATCH: atualizar prefixo (body: { id, ...campos }).
 * DELETE: remover prefixo (body: { id }).
 *
 * Exige sessão válida e permissão `forum:manage_nodes`.
 */
import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";
import type { SqlValue } from "@/lib/db/dialect";
import { userCan } from "@/lib/forum/access";
import { recordAudit } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

async function requireNodesManager() {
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
  if (!userCan(user, "forum:manage_nodes")) {
    return {
      ok: false as const,
      res: NextResponse.json(
        { error: "Sem permissão para gerir prefixos do fórum." },
        { status: 403, headers: NO_STORE_HEADERS },
      ),
    };
  }
  return { ok: true as const, user };
}

export async function GET() {
  const check = await requireNodesManager();
  if (!check.ok) return check.res;

  try {
    const db = await getPostgresDialect();
    const res = await db.query(
      `select id, slug, label, color_token, display_order, is_staff_only
       from forum_prefixes
       order by display_order`,
    );
    return NextResponse.json(
      { prefixes: res.rows },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível carregar prefixos." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request: NextRequest) {
  const check = await requireNodesManager();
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

  const p = raw as Record<string, unknown>;
  const id = typeof p.id === "string" ? p.id.trim() : "";
  const slug = typeof p.slug === "string" ? p.slug.trim() : "";
  const label = typeof p.label === "string" ? p.label.trim() : "";
  const colorToken =
    typeof p.colorToken === "string" ? p.colorToken.trim() : "bg-blue-500";
  const displayOrder = typeof p.displayOrder === "number" ? p.displayOrder : 0;
  const isStaffOnly = p.isStaffOnly === true;

  if (!id || !slug || !label) {
    return NextResponse.json(
      { error: "id, slug e label são obrigatórios." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const db = await getPostgresDialect();
    await db.query(
      `insert into forum_prefixes (id, slug, label, color_token, display_order, is_staff_only)
       values ($1, $2, $3, $4, $5, $6)`,
      [id, slug, label, colorToken, displayOrder, isStaffOnly],
    );

    await recordAudit({
      action: "forum.prefix_created",
      actorId: user.id,
      actorRole: undefined,
      targetType: "forum_prefix",
      targetId: id,
      metadata: { slug, label },
    });

    return NextResponse.json(
      { ok: true },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível criar prefixo." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const check = await requireNodesManager();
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

  const p = raw as Record<string, unknown>;
  const id = typeof p.id === "string" ? p.id.trim() : "";

  if (!id) {
    return NextResponse.json(
      { error: "id é obrigatório." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const sets: string[] = [];
  const vals: SqlValue[] = [];
  let i = 1;

  const fields: Record<string, unknown> = {};
  if (typeof p.slug === "string") fields["slug"] = p.slug.trim();
  if (typeof p.label === "string") fields["label"] = p.label.trim();
  if (typeof p.colorToken === "string")
    fields["color_token"] = p.colorToken.trim();
  if (typeof p.displayOrder === "number")
    fields["display_order"] = p.displayOrder;
  if (typeof p.isStaffOnly === "boolean")
    fields["is_staff_only"] = p.isStaffOnly;

  for (const [key, value] of Object.entries(fields)) {
    sets.push(`${key} = $${i++}`);
    vals.push(value as SqlValue);
  }

  if (sets.length === 0) {
    return NextResponse.json(
      { error: "Nenhum campo para atualizar." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  vals.push(id);

  try {
    const db = await getPostgresDialect();
    await db.query(
      `update forum_prefixes set ${sets.join(", ")} where id = $${i}`,
      vals,
    );

    await recordAudit({
      action: "forum.prefix_updated",
      actorId: user.id,
      actorRole: undefined,
      targetType: "forum_prefix",
      targetId: id,
      metadata: fields,
    });

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível atualizar prefixo." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const check = await requireNodesManager();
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

  const p = raw as Record<string, unknown>;
  const id = typeof p.id === "string" ? p.id.trim() : "";

  if (!id) {
    return NextResponse.json(
      { error: "id é obrigatório." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const db = await getPostgresDialect();
    await db.query(`delete from forum_prefixes where id = $1`, [id]);

    await recordAudit({
      action: "forum.prefix_deleted",
      actorId: user.id,
      actorRole: undefined,
      targetType: "forum_prefix",
      targetId: id,
      metadata: {},
    });

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível remover prefixo." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
