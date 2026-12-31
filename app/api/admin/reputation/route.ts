/**
 * BitRaiz — Ajustes de reputação (/api/admin/reputation).
 *
 * POST: aplicar um castigo (karma e/ou pontos a retirar) com motivo.
 * GET: últimos castigos aplicados.
 *
 * Exige sessão válida e permissão `admin:manage_roles`. Todas as respostas
 * levam `Cache-Control: no-store`.
 */
import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { recordAudit } from "@/lib/admin/audit";
import { deductReputation } from "@/lib/auth/reputation";
import { getPostgresDialect } from "@/lib/db/postgres";
import { userCan } from "@/lib/forum/access";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const MAX_REASON_LENGTH = 500;
const MAX_DELTA = 100000;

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
        { error: "Sem permissão para ajustes de reputação." },
        { status: 403, headers: NO_STORE_HEADERS },
      ),
    };
  }
  return { ok: true as const, user };
}

function parseNonNegativeInt(value: unknown, field: string): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${field} inválido.`);
  }
  if (parsed > MAX_DELTA) {
    throw new Error(`${field} excede o máximo permitido (${MAX_DELTA}).`);
  }
  return parsed;
}

export async function GET() {
  const check = await requireAdmin();
  if (!check.ok) return check.res;

  try {
    const db = await getPostgresDialect();
    const result = await db.query(
      `select p.id, p.user_id, p.karma_delta, p.points_delta, p.reason,
              p.actor_id, p.created_at, u.handle, u.display_name
         from reputation_penalties p
         join users u on u.id = p.user_id
        order by p.created_at desc
        limit 50`,
    );

    type PenaltyRow = {
      id: string;
      user_id: string;
      karma_delta: number;
      points_delta: number;
      reason: string;
      actor_id: string;
      created_at: Date;
      handle: string;
      display_name: string;
    };

    return NextResponse.json(
      {
        penalties: (result.rows as PenaltyRow[]).map((row) => ({
          id: row.id,
          userId: row.user_id,
          handle: row.handle,
          displayName: row.display_name,
          karmaDelta: row.karma_delta,
          pointsDelta: row.points_delta,
          reason: row.reason,
          actorId: row.actor_id,
          createdAt: new Date(row.created_at).toISOString(),
        })),
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível carregar os castigos." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request: NextRequest) {
  const check = await requireAdmin();
  if (!check.ok) return check.res;
  const actor = check.user;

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
    typeof payload.reason === "string" ? payload.reason.trim() : "";

  if (!userId) {
    return NextResponse.json(
      { error: "userId é obrigatório." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
  if (reason.length > MAX_REASON_LENGTH) {
    return NextResponse.json(
      { error: `O motivo é longo demais (máximo ${MAX_REASON_LENGTH} caracteres).` },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  let karma: number;
  let points: number;
  try {
    karma = parseNonNegativeInt(payload.karma ?? 0, "Karma");
    points = parseNonNegativeInt(payload.points ?? 0, "Pontos");
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Valor inválido." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (karma === 0 && points === 0) {
    return NextResponse.json(
      { error: "Indique karma ou pontos a retirar." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const db = await getPostgresDialect();
    const result = await deductReputation(db, {
      userId,
      karma,
      points,
      reason: reason || "Sem motivo especificado.",
      actorId: actor.id,
    });

    await recordAudit({
      action: "user.reputation_penalized",
      actorId: actor.id,
      targetType: "user",
      targetId: userId,
      metadata: {
        karmaRemoved: result.karmaRemoved,
        pointsRemoved: result.pointsRemoved,
        reason: reason || "Sem motivo especificado.",
        penaltyId: result.penaltyId,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        karma: result.karma,
        points: result.points,
        karmaRemoved: result.karmaRemoved,
        pointsRemoved: result.pointsRemoved,
        penaltyId: result.penaltyId,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Não foi possível aplicar o castigo.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
}