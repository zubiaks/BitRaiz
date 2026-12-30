/**
 * BitRaiz
 *
 * Responsabilidade:
 * Atribui karma (reputação permanente) e pontos (gastáveis) por ações do
 * utilizador no fórum. Nunca falha a ação principal: erros de atribuição
 * são silenciosos e registrados apenas no console.
 *
 * Dependências:
 * - lib/db/postgres (dialeto)
 */

export type PointsAction =
  | "forum_topic"
  | "forum_reply"
  | "forum_solution"
  | "redeem"
  | "admin";

const POINTS_BY_ACTION: Record<PointsAction, number> = {
  forum_topic: 5,
  forum_reply: 2,
  forum_solution: 10,
  redeem: 0,
  admin: 0,
};

const KARMA_BY_ACTION: Record<PointsAction, number> = {
  forum_topic: 1,
  forum_reply: 1,
  forum_solution: 5,
  redeem: 0,
  admin: 0,
};

/**
 * Atribui pontos e karma por uma ação. Gera o id da transação internamente.
 * `referenceId` e `referenceType` são opcionais (ex.: id do tópico/resposta).
 */
export async function awardPointsAndKarma({
  userId,
  action,
  referenceId,
  referenceType,
}: {
  userId: string;
  action: PointsAction;
  referenceId?: string;
  referenceType?: string;
}): Promise<void> {
  const points = POINTS_BY_ACTION[action];
  const karma = KARMA_BY_ACTION[action];

  try {
    const { getPostgresDialect } = await import("@/lib/db/postgres");
    const db = await getPostgresDialect();

    const id = `pt_${crypto.randomUUID()}`;

    await db.query(
      `
      insert into point_transactions
        (id, user_id, amount, type, reference_id, reference_type)
      values ($1, $2, $3, $4, $5, $6)
      `,
      [id, userId, points, action, referenceId ?? null, referenceType ?? null],
    );

    if (points !== 0) {
      await db.query(
        `update users set points = points + $1 where id = $2`,
        [points, userId],
      );
    }

    if (karma !== 0) {
      await db.query(
        `update users set karma = karma + $1 where id = $2`,
        [karma, userId],
      );
    }

    await db.close();
  } catch {
    // Silencioso: nunca falha a ação principal por causa de pontos/karma.
  }
}
