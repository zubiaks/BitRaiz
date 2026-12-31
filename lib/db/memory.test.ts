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
      "0014_forum_notifications_moderation",
      "0015_forum_moderation_actions",
      "0016_forum_notification_prefs",
      "0017_forum_author_edit",
      "0018_forum_bookmarks",
      "0019_forum_presence",
      "0020_member_profile_extras",
      "0021_forum_thread_reads",
      "0022_activity_mentions",
      "0023_forum_team_rank",
      "0024_forum_short_id_solution_karma",
      "0025_media_upload_rate_limits",
      "0026_media_uploads",
      "0027_forum_hierarchy_and_prefixes",
      "0028_forum_notifications",
      "0029_forum_fulltext_search",
      "0030_forum_lab_threads",
      "0031_user_nick",
      "0032_mensagens_privadas",
      "0033_forum_category_colors",
      "0034_forum_thread_views",
      "0035_forum_integrity",
      "0036_user_points_rewards",
      "0037_forum_categories_main",
      "0038_forum_reputation_penalties",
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
      "0014_forum_notifications_moderation",
      "0015_forum_moderation_actions",
      "0016_forum_notification_prefs",
      "0017_forum_author_edit",
      "0018_forum_bookmarks",
      "0019_forum_presence",
      "0020_member_profile_extras",
      "0021_forum_thread_reads",
      "0022_activity_mentions",
      "0023_forum_team_rank",
      "0024_forum_short_id_solution_karma",
      "0025_media_upload_rate_limits",
      "0026_media_uploads",
      "0027_forum_hierarchy_and_prefixes",
      "0028_forum_notifications",
      "0029_forum_fulltext_search",
      "0030_forum_lab_threads",
      "0031_user_nick",
      "0032_mensagens_privadas",
      "0033_forum_category_colors",
      "0034_forum_thread_views",
      "0035_forum_integrity",
      "0036_user_points_rewards",
      "0037_forum_categories_main",
      "0038_forum_reputation_penalties",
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

  it("a migração 0014 cria forum_notifications e forum_reports", async () => {
    const db = new MemoryDialect();
    await migrate(db);

    // forum_notifications existe e aceita insert
    await db.query(
      `insert into forum_notifications (id, user_id, actor_user_id, thread_slug, reply_id, kind, read_at, created_at)
       values ($1, $2, $3, $4, $5, $6, null, $7)`,
      ["n1", "u1", "u2", "topico-1", "r1", "reply", new Date().toISOString()],
    );

    const { rows: notifRows } = await db.query(
      `select id, user_id, kind from forum_notifications where id = $1`,
      ["n1"],
    );
    expect(notifRows).toHaveLength(1);
    expect(notifRows[0].user_id).toBe("u1");
    expect(notifRows[0].kind).toBe("reply");

    // forum_reports existe e aceita insert
    await db.query(
      `insert into forum_reports (id, thread_slug, reply_id, reporter_user_id, reason, status, resolved_by, resolved_at, created_at)
       values ($1, $2, $3, $4, $5, $6, null, null, $7)`,
      [
        "rep1",
        "topico-1",
        null,
        "u1",
        "Spam",
        "open",
        new Date().toISOString(),
      ],
    );

    const { rows: reportRows } = await db.query(
      `select id, thread_slug, reason, status from forum_reports where id = $1`,
      ["rep1"],
    );
    expect(reportRows).toHaveLength(1);
    expect(reportRows[0].thread_slug).toBe("topico-1");
    expect(reportRows[0].reason).toBe("Spam");
    expect(reportRows[0].status).toBe("open");

    // Índice composto existe (create index é idempotente e não lança)
    await db.query(
      `create index if not exists forum_notifications_user_read_created_idx
         on forum_notifications (user_id, read_at, created_at desc)`,
    );
  });

  it("a migração 0016 cria forum_notification_preferences e forum_thread_mutes", async () => {
    const db = new MemoryDialect();
    await migrate(db);

    // forum_notification_preferences existe e aceita insert
    await db.query(
      `insert into forum_notification_preferences (user_id, notify_replies, notify_mentions, notify_moderation, updated_at)
       values ($1, $2, $3, $4, $5)`,
      ["u1", true, true, false, new Date().toISOString()],
    );

    const { rows: prefRows } = await db.query(
      `select user_id, notify_replies, notify_mentions, notify_moderation
         from forum_notification_preferences where user_id = $1`,
      ["u1"],
    );
    expect(prefRows).toHaveLength(1);
    expect(prefRows[0].notify_replies).toBe(true);
    expect(prefRows[0].notify_mentions).toBe(true);
    expect(prefRows[0].notify_moderation).toBe(false);

    // forum_thread_mutes existe e aceita insert
    await db.query(
      `insert into forum_thread_mutes (user_id, thread_slug, created_at)
       values ($1, $2, $3)`,
      ["u1", "topico-1", new Date().toISOString()],
    );

    const { rows: muteRows } = await db.query(
      `select user_id, thread_slug from forum_thread_mutes where user_id = $1`,
      ["u1"],
    );
    expect(muteRows).toHaveLength(1);
    expect(muteRows[0].thread_slug).toBe("topico-1");
  });
});
