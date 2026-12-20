import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";

/**
 * O motor em memória é o que permite testar SQL sem servidor. Se ele estiver
 * errado, todos os testes dos adaptadores passam por engano — por isso ele
 * também tem testes.
 */
describe("MemoryDialect", () => {
  it("corre as migrações uma vez e reconhece as que já correu", async () => {
    const db = new MemoryDialect();

    const first = await migrate(db);
    expect(first.applied).toEqual([
      "0001_esquema_inicial",
      "0002_contas",
      "0003_espacos_e_materiais",
      "0004_progresso_e_colecoes",
      "0005_forum",
      "0006_auth_identidades_sessoes",
      "0007_auth_sessions_authenticated_at",
      "0008_audit_events",
      "0009_backfill_auth_identities",
      "0010_email_challenges",
      "0011_email_rate_limits",
      "0012_webauthn_recovery_codes",
      "0013_indices_expiracao",
    ]);

    const again = await migrate(db);
    expect(again.applied).toEqual([]);
    expect(again.skipped).toEqual([
      "0001_esquema_inicial",
      "0002_contas",
      "0003_espacos_e_materiais",
      "0004_progresso_e_colecoes",
      "0005_forum",
      "0006_auth_identidades_sessoes",
      "0007_auth_sessions_authenticated_at",
      "0008_audit_events",
      "0009_backfill_auth_identities",
      "0010_email_challenges",
      "0011_email_rate_limits",
      "0012_webauthn_recovery_codes",
      "0013_indices_expiracao",
    ]);
  });

  it("insere, filtra por where e ordena", async () => {
    const db = new MemoryDialect();
    await migrate(db);

    for (const [id, status, date] of [
      ["a1", "Nova", "2026-12-01"],
      ["a2", "Aceite", "2026-12-03"],
      ["a3", "Aceite", "2026-12-02"],
    ]) {
      await db.query(
        `insert into contributions (id, type, status, author_name, title, body, created_at)
         values ($1, 'erro', $2, 'Ana', 'Título', 'Corpo suficientemente longo', $3)`,
        [id, status, date],
      );
    }

    const { rows } = await db.query(
      `select * from contributions where status = $1 order by created_at desc`,
      ["Aceite"],
    );

    expect(rows.map((row) => row.id)).toEqual(["a2", "a3"]);
  });

  it("aplica os defaults declarados na tabela", async () => {
    const db = new MemoryDialect();
    await migrate(db);

    await db.query(
      `insert into contributions (id, type, title, body) values ($1, 'erro', 'T', 'B')`,
      ["b1"],
    );

    const { rows } = await db.query(`select * from contributions`);
    expect(rows[0].status).toBe("Nova");
    expect(rows[0].author_name).toBe("Anónimo");
  });

  it("update muda só as linhas que cumprem o where", async () => {
    const db = new MemoryDialect();
    await migrate(db);

    await db.query(
      `insert into contributions (id, type, title, body) values ('c1', 'erro', 'T', 'B')`,
    );
    await db.query(
      `insert into contributions (id, type, title, body) values ('c2', 'erro', 'T', 'B')`,
    );

    const updated = await db.query(
      `update contributions set status = $1, reviewed_at = $2 where id = $3`,
      ["Aceite", "2026-12-09", "c1"],
    );
    expect(updated.rowCount).toBe(1);

    const { rows } = await db.query(
      `select * from contributions where id = $1`,
      ["c2"],
    );
    expect(rows[0].status).toBe("Nova");
  });

  it("count(*) devolve o número de linhas", async () => {
    const db = new MemoryDialect();
    await migrate(db);
    const { rows } = await db.query(`select count(*) as n from contributions`);
    expect(rows[0].n).toBe(0);
  });

  it("uma transação que falha repõe o estado", async () => {
    const db = new MemoryDialect();
    await migrate(db);

    await expect(
      db.transaction(async (tx) => {
        await tx.query(
          `insert into contributions (id, type, title, body) values ('d1', 'erro', 'T', 'B')`,
        );
        throw new Error("falhou a meio");
      }),
    ).rejects.toThrow("falhou a meio");

    const { rows } = await db.query(`select count(*) as n from contributions`);
    expect(rows[0].n).toBe(0);
  });

  it("recusa SQL que não entende em vez de o ignorar", async () => {
    const db = new MemoryDialect();
    await migrate(db);

    await expect(
      db.query(`select * from contributions join users on users.id = 1`),
    ).rejects.toThrow();
  });

  it("recusa uma tabela que não existe", async () => {
    const db = new MemoryDialect();
    await expect(db.query(`select * from nao_existe`)).rejects.toThrow(
      /does not exist/,
    );
  });
});
