import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { deductReputation } from "./reputation";

async function setupUser(karma: number, points: number) {
  const db = new MemoryDialect();
  await migrate(db);
  await db.query(
    `insert into users (id, handle, display_name, email, karma, points)
     values ($1, 'alvo', 'Alvo', 'alvo@example.test', $2, $3)`,
    ["user-1", karma, points],
  );
  return db;
}

describe("lib/auth/reputation", () => {
  it("deduz karma e pontos e regista o castigo", async () => {
    const db = await setupUser(100, 50);

    const result = await deductReputation(db, {
      userId: "user-1",
      karma: 30,
      points: 20,
      reason: "Conteúdo enganoso",
      actorId: "admin-1",
    });

    expect(result.karmaRemoved).toBe(30);
    expect(result.pointsRemoved).toBe(20);
    expect(result.karma).toBe(70);
    expect(result.points).toBe(30);

    const penalties = await db.query(
      `select karma_delta, points_delta, reason from reputation_penalties
       where user_id = $1`,
      ["user-1"],
    );
    expect(penalties.rows).toHaveLength(1);
    expect(penalties.rows[0].karma_delta).toBe(-30);
    expect(penalties.rows[0].points_delta).toBe(-20);
    expect(penalties.rows[0].reason).toBe("Conteúdo enganoso");

    const transactions = await db.query(
      `select amount, type from point_transactions where user_id = $1`,
      ["user-1"],
    );
    expect(transactions.rows).toHaveLength(1);
    expect(transactions.rows[0].amount).toBe(-20);
    expect(transactions.rows[0].type).toBe("penalty");
  });

  it("nunca deixa o karma abaixo de zero", async () => {
    const db = await setupUser(10, 0);

    const result = await deductReputation(db, {
      userId: "user-1",
      karma: 500,
      points: 0,
      reason: "Abuso",
      actorId: "admin-1",
    });

    expect(result.karmaRemoved).toBe(10);
    expect(result.pointsRemoved).toBe(0);
    expect(result.karma).toBe(0);
    expect(result.points).toBe(0);
  });

  it("recusa castigos sem efeito ou sem motivo", async () => {
    const db = await setupUser(10, 5);

    await expect(
      deductReputation(db, {
        userId: "user-1",
        karma: 0,
        points: 0,
        reason: "Teste",
        actorId: "admin-1",
      }),
    ).rejects.toThrow(/karma ou pontos/);

    await expect(
      deductReputation(db, {
        userId: "user-1",
        karma: 1,
        points: 0,
        reason: "   ",
        actorId: "admin-1",
      }),
    ).rejects.toThrow(/motivo/);

    await expect(
      deductReputation(db, {
        userId: "nao-existe",
        karma: 1,
        points: 0,
        reason: "Teste",
        actorId: "admin-1",
      }),
    ).rejects.toThrow(/não encontrado/);
  });
});