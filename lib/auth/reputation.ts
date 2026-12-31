/**
 * BitRaiz
 *
 * Responsabilidade:
 * Aplicar castigos de reputação: retirar karma e/ou pontos de um utilizador,
 * com piso em zero, registo no histórico de pontos e auditoria fora deste
 * módulo. Tudo corre numa transação para não deixar saldo a meio.
 *
 * Dependências:
 * - lib/db/dialect (contrato)
 *
 * Utilizado por:
 * - app/api/admin/reputation/route.ts
 */

import type { Dialect } from "@/lib/db/dialect";

export type ReputationAdjustment = {
  userId: string;
  /** Quantos pontos de karma retirar (>= 0). O valor efetivo pode ser menor. */
  karma: number;
  /** Quantos pontos gastos retirar (>= 0). O valor efetivo pode ser menor. */
  points: number;
  reason: string;
  actorId: string;
};

export type ReputationResult = {
  penaltyId: string;
  karmaRemoved: number;
  pointsRemoved: number;
  karma: number;
  points: number;
};

const MAX_REASON_LENGTH = 500;

/**
 * Deduct karma e/ou pontos do utilizador, nunca abaixo de zero.
 * Lança erro de validação ou se não houver saldo; o chamador converte em 400.
 */
export async function deductReputation(
  db: Dialect,
  input: ReputationAdjustment,
): Promise<ReputationResult> {
  const karma = Math.trunc(input.karma);
  const points = Math.trunc(input.points);

  if (!Number.isFinite(karma) || karma < 0) {
    throw new Error("Karma inválido.");
  }
  if (!Number.isFinite(points) || points < 0) {
    throw new Error("Pontos inválidos.");
  }
  if (karma === 0 && points === 0) {
    throw new Error("Indique karma ou pontos a retirar.");
  }

  const reason = input.reason.trim();
  if (!reason) throw new Error("Indique o motivo da penalidade.");
  if (reason.length > MAX_REASON_LENGTH) {
    throw new Error(`O motivo é longo demais (máximo ${MAX_REASON_LENGTH} caracteres).`);
  }
  if (!input.userId) throw new Error("Utilizador inválido.");
  if (!input.actorId) throw new Error("Ator inválido.");

  return db.transaction(async (tx) => {
    const current = await tx.query(
      `select karma, points from users where id = $1`,
      [input.userId],
    );
    const row = current.rows[0];
    if (!row) throw new Error("Utilizador não encontrado.");

    const currentKarma = Number(row.karma ?? 0);
    const currentPoints = Number(row.points ?? 0);
    const karmaRemoved = Math.min(karma, currentKarma);
    const pointsRemoved = Math.min(points, currentPoints);

    if (karmaRemoved === 0 && pointsRemoved === 0) {
      throw new Error("O utilizador já não tem karma nem pontos para retirar.");
    }

    const newKarma = currentKarma - karmaRemoved;
    const newPoints = currentPoints - pointsRemoved;
    const penaltyId = `rp_${crypto.randomUUID()}`;

    await tx.query(
      `update users set karma = $1, points = $2 where id = $3`,
      [newKarma, newPoints, input.userId],
    );

    if (pointsRemoved !== 0) {
      await tx.query(
        `insert into point_transactions
          (id, user_id, amount, type, reference_id, reference_type)
         values ($1, $2, $3, $4, $5, $6)`,
        [
          `pt_${crypto.randomUUID()}`,
          input.userId,
          -pointsRemoved,
          "penalty",
          penaltyId,
          "reputation_penalty",
        ],
      );
    }

    await tx.query(
      `insert into reputation_penalties
        (id, user_id, karma_delta, points_delta, reason, actor_id)
       values ($1, $2, $3, $4, $5, $6)`,
      [
        penaltyId,
        input.userId,
        -karmaRemoved,
        -pointsRemoved,
        reason,
        input.actorId,
      ],
    );

    return {
      penaltyId,
      karmaRemoved,
      pointsRemoved,
      karma: newKarma,
      points: newPoints,
    };
  });
}