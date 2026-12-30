import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";

type RouteContext = {
  params: Promise<Record<string, never>>;
};

export async function POST(request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const payload = raw as Record<string, unknown>;
  const rewardId =
    typeof payload.rewardId === "string" && payload.rewardId.length > 0
      ? payload.rewardId
      : null;

  if (!rewardId) {
    return NextResponse.json({ error: "ID da recompensa é obrigatório." }, { status: 400 });
  }

  let db;
  try {
    db = await getPostgresDialect();

    // Busca a recompensa e o saldo do utilizador numa só passagem.
    const [rewardResult, userResult] = await Promise.all([
      db.query(`select id, name, cost, type, config from rewards where id = $1 and active = true`, [rewardId]),
      db.query(`select id, points from users where id = $1`, [user.id]),
    ]);

    const reward = rewardResult.rows[0];
    if (!reward) {
      await db.close();
      return NextResponse.json({ error: "Recompensa não encontrada ou inativa." }, { status: 404 });
    }

    const currentPoints = Number(userResult.rows[0]?.points ?? 0);
    if (currentPoints < Number(reward.cost)) {
      await db.close();
      return NextResponse.json(
        { error: "Pontos insuficientes para resgatar esta recompensa." },
        { status: 400 },
      );
    }

    const redemptionId = `rr_${crypto.randomUUID()}`;
    const transactionId = `pt_${crypto.randomUUID()}`;

    // Debita os pontos, grava a transação e o resgate numa transação.
    await db.query(`begin`);
    await db.query(
      `update users set points = points - $1 where id = $2`,
      [Number(reward.cost), user.id],
    );
    await db.query(
      `insert into point_transactions (id, user_id, amount, type, reference_id, reference_type)
       values ($1, $2, $3, $4, $5, $6)`,
      [transactionId, user.id, -Number(reward.cost), "redeem", rewardId, "reward"],
    );
    await db.query(
      `insert into user_reward_redemptions (id, user_id, reward_id, points_spent, redeemed_at, fulfilled)
       values ($1, $2, $3, $4, now(), false)`,
      [redemptionId, user.id, rewardId, Number(reward.cost)],
    );
    await db.query(`commit`);
    await db.close();

    return NextResponse.json({
      ok: true,
      redemptionId,
      reward: { id: reward.id, name: reward.name, type: reward.type, cost: reward.cost },
      pointsSpent: Number(reward.cost),
    });
  } catch (error) {
    try {
      await db?.query(`rollback`);
    } catch {
      // Ignora falha de rollback.
    }
    await db?.close();
    return NextResponse.json({ error: "Não foi possível resgatar a recompensa." }, { status: 500 });
  }
}
