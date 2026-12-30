import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresAuthStore } from "@/lib/auth/stores/postgres-store";
import { PostgresFavouriteStore } from "@/lib/auth/stores/postgres-favourites";
import {
  DELETED_MEMBER,
  eraseAccount,
} from "@/lib/auth/stores/postgres-account";
import { InMemoryStorageClient } from "@/lib/media/storage-client";

/**
 * Apagar uma conta.
 *
 * Duas coisas têm de ser verdade ao mesmo tempo: **sai tudo** o que só àquela
 * pessoa pertence, e **fica** o conteúdo editorial que outras pessoas já
 * viram — sem o ligar a quem saiu.
 */

const ANA = {
  id: "u-001",
  handle: "ana",
  displayName: "Ana",
  email: "ana@example.com",
  avatarUrl: null,
  nick: null,
  bio: null,
  signature: null,
  karma: 0,
  points: 0,
  createdAt: "2026-12-09T10:00:00.000Z",
  provider: "github" as const,
  providerId: "1",
};

const BRUNO = {
  id: "u-002",
  handle: "bruno",
  displayName: "Bruno",
  email: "bruno@example.com",
  avatarUrl: null,
  nick: null,
  bio: null,
  signature: null,
  karma: 0,
  points: 0,
  createdAt: "2026-12-09T10:00:00.000Z",
  provider: "github" as const,
  providerId: "2",
};

async function setup() {
  const db = new MemoryDialect();
  await migrate(db);

  const auth = new PostgresAuthStore(db);
  const favs = new PostgresFavouriteStore(db);

  await auth.upsertUser(ANA);
  await auth.upsertUser(BRUNO);

  await favs.add("u-001", {
    kind: "artigo",
    slug: "git",
    savedAt: ANA.createdAt,
  });
  await favs.add("u-002", {
    kind: "artigo",
    slug: "linux",
    savedAt: BRUNO.createdAt,
  });

  await auth.createSession({
    token: "sessao-ana",
    userId: "u-001",
    createdAt: ANA.createdAt,
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  });

  await db.query(
    `insert into contributions (id, type, title, body, author_name, author_email, status, created_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      "c-001",
      "artigo",
      "Um artigo da Ana",
      "Texto publicado e revisto.",
      "Ana",
      "ana@example.com",
      "Aceite",
      ANA.createdAt,
    ],
  );

  await db.query(
    `insert into contributions (id, type, title, body, author_name, author_email, status, created_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      "c-002",
      "erro",
      "Um erro do Bruno",
      "Texto publicado e revisto.",
      "Bruno",
      "bruno@example.com",
      "Aceite",
      BRUNO.createdAt,
    ],
  );

  return { db, auth, favs };
}

describe("eraseAccount", () => {
  it("apaga a conta, a sessão e os favoritos de quem pediu", async () => {
    const { db, auth, favs } = await setup();

    const erased = await eraseAccount(db, "u-001");

    expect(erased).toMatchObject({
      user: true,
      sessions: 1,
      favourites: 1,
      notificationsDeleted: 0,
      reportsAnonymized: 0,
    });

    expect(await auth.findUserById("u-001")).toBeNull();
    expect(await auth.findSession("sessao-ana")).toBeNull();
    expect(await favs.list("u-001")).toHaveLength(0);
  });

  it("não toca nos dados de outra pessoa", async () => {
    const { db, auth, favs } = await setup();

    await eraseAccount(db, "u-001");

    expect(await auth.findUserById("u-002")).not.toBeNull();
    expect(await favs.list("u-002")).toHaveLength(1);
  });

  it("as contribuições ficam, mas deixam de ter autor", async () => {
    const { db } = await setup();

    const erased = await eraseAccount(db, "u-001");
    expect(erased.contributionsAnonymised).toBe(1);

    const { rows } = await db.query(
      `select author_name, author_email from contributions where id = $1`,
      ["c-001"],
    );

    expect(rows[0].author_name).toBe(DELETED_MEMBER);
    expect(rows[0].author_email).toBeNull();
  });

  it("a contribuição de outra pessoa não é anonimizada", async () => {
    const { db } = await setup();

    await eraseAccount(db, "u-001");

    const { rows } = await db.query(
      `select author_name from contributions where id = $1`,
      ["c-002"],
    );
    expect(rows[0].author_name).toBe("Bruno");
  });

  it("apaga avatar, assinatura e uploads não anexados, preservando anexos", async () => {
    const { db } = await setup();
    const storage = new InMemoryStorageClient();
    const keys = [
      "avatars/u-001/v1.webp",
      "signatures/u-001/v1.webp",
      "forum/u-001/pending.webp",
      "forum/u-001/orphaned.webp",
      "forum/u-001/attached.webp",
    ];

    for (const key of keys) {
      await storage.put({
        key,
        contentType: "image/webp",
        body: Buffer.from("imagem"),
      });
    }

    await db.query(
      `update users set avatar_url = $1, signature = $2 where id = $3`,
      [
        `https://cdn.example/${keys[0]}`,
        `https://cdn.example/${keys[1]}`,
        "u-001",
      ],
    );

    for (const row of [
      { key: keys[2], status: "pending" },
      { key: keys[3], status: "orphaned" },
      { key: keys[4], status: "attached" },
    ]) {
      await db.query(
        `insert into media_uploads (key, user_id, status, url)
         values ($1, 'u-001', $2, $3)`,
        [row.key, row.status, `https://cdn.example/${row.key}`],
      );
    }

    const erased = await eraseAccount(db, "u-001", storage);

    expect(erased.mediaFilesDeleted).toBe(4);
    expect(erased.mediaUploadsDeleted).toBe(2);

    for (const key of keys.slice(0, 4)) {
      expect(await storage.exists(key)).toBe(false);
    }
    expect(await storage.exists(keys[4])).toBe(true);

    const remaining = await db.query(
      `select key, status from media_uploads where user_id = 'u-001'`,
    );
    expect(remaining.rows).toEqual([{ key: keys[4], status: "attached" }]);
  });

  it("apagar uma conta que já não existe não é um erro", async () => {
    const { db } = await setup();

    const erased = await eraseAccount(db, "nao-existe");

    expect(erased.user).toBe(false);
    expect(erased.sessions).toBe(0);
    expect(erased.favourites).toBe(0);
  });
});

describe("eraseAccount — modelo auth (0006) e fórum", () => {
  /** Insere um tópico, resposta, identidade e sessão do utilizador. */
  async function seed(
    db: MemoryDialect,
    userId: string,
    tag: string,
    author: string,
  ) {
    await db.query(
      `insert into forum_threads (id, slug, title, body, author, author_id, created_at)
       values ($1, $2, $3, 'corpo', $4, $5, $6)`,
      [
        `t-${tag}`,
        `slug-${tag}`,
        `Tópico ${tag}`,
        author,
        userId,
        "2026-12-01T00:00:00.000Z",
      ],
    );
    await db.query(
      `insert into forum_replies (id, thread_id, author, author_id, body, created_at)
       values ($1, $2, $3, $4, 'resposta', $5)`,
      [`r-${tag}`, `t-${tag}`, author, userId, "2026-12-01T00:00:00.000Z"],
    );
    await db.query(
      `insert into auth_identities (id, user_id, provider, provider_subject, created_at)
       values ($1, $2, 'github', 'sub-${tag}', $4)`,
      [`id-${tag}`, userId, "2026-12-01T00:00:00.000Z"],
    );
    await db.query(
      `insert into auth_sessions
         (id, user_id, token_hash, auth_method, created_at, authenticated_at, expires_at)
       values ($1, $2, $3, 'github', $4, $4, $5)`,
      [
        `s-${tag}`,
        userId,
        `hash-${tag}`,
        "2026-12-01T00:00:00.000Z",
        "2026-12-02T00:00:00.000Z",
      ],
    );
  }

  it("anonimiza o autor do fórum e apaga identidades/sessões, devolvendo contagens", async () => {
    const { db } = await setup();
    await seed(db, "u-001", "ana", "Ana");
    await seed(db, "u-002", "bruno", "Bruno");

    const erased = await eraseAccount(db, "u-001");

    expect(erased).toMatchObject({
      user: true,
      sessions: 1, // sessão legada do setup()
      favourites: 1,
      identitiesDeleted: 1,
      authSessionsRevoked: 1,
      threadsAnonymised: 1,
      repliesAnonymised: 1,
      contributionsAnonymised: 1,
      notificationsDeleted: 0,
      reportsAnonymized: 0,
    });

    // Fórum da Ana: texto do autor anonimizado (a ligação author_id passa a
    // null no Postgres por FK; o motor de memória não a aplica, por isso
    // verifica-se o texto, que é o objetivo de privacidade).
    const thread = await db.query(
      `select author from forum_threads where id = $1`,
      ["t-ana"],
    );
    expect(thread.rows[0].author).toBe(DELETED_MEMBER);

    // Identidade e sessão auth da Ana apagadas.
    const identities = await db.query(
      `select id from auth_identities where user_id = $1`,
      ["u-001"],
    );
    expect(identities.rowCount).toBe(0);
    const sessions = await db.query(
      `select id from auth_sessions where user_id = $1`,
      ["u-001"],
    );
    expect(sessions.rowCount).toBe(0);
  });

  it("não toca no fórum nem no modelo auth de outra pessoa", async () => {
    const { db } = await setup();
    await seed(db, "u-001", "ana", "Ana");
    await seed(db, "u-002", "bruno", "Bruno");

    await eraseAccount(db, "u-001");

    const brunoThread = await db.query(
      `select author from forum_threads where id = $1`,
      ["t-bruno"],
    );
    expect(brunoThread.rows[0].author).toBe("Bruno");
    expect(brunoThread.rows[0].author).not.toBe(DELETED_MEMBER);

    const brunoReply = await db.query(
      `select author from forum_replies where id = $1`,
      ["r-bruno"],
    );
    expect(brunoReply.rows[0].author).toBe("Bruno");

    const brunoIdentity = await db.query(
      `select id from auth_identities where user_id = $1`,
      ["u-002"],
    );
    expect(brunoIdentity.rowCount).toBe(1);

    const brunoSession = await db.query(
      `select id from auth_sessions where user_id = $1`,
      ["u-002"],
    );
    expect(brunoSession.rowCount).toBe(1);
  });

  it("apaga notificações e anonimiza denúncias do utilizador eliminado", async () => {
    const { db } = await setup();

    await db.query(
      `insert into forum_notifications (id, user_id, actor_user_id, thread_slug, reply_id, kind, read_at, created_at)
       values ($1, $2, $3, $4, $5, $6, null, $7)`,
      [
        "n-ana",
        "u-001",
        "u-002",
        "topico-1",
        "r1",
        "reply",
        "2026-12-01T00:00:00.000Z",
      ],
    );
    await db.query(
      `insert into forum_notifications (id, user_id, actor_user_id, thread_slug, reply_id, kind, read_at, created_at)
       values ($1, $2, $3, $4, $5, $6, null, $7)`,
      [
        "n-bruno",
        "u-002",
        null,
        "topico-2",
        null,
        "mention",
        "2026-12-01T00:00:00.000Z",
      ],
    );
    await db.query(
      `insert into forum_reports (id, thread_slug, reply_id, reporter_user_id, reason, status, resolved_by, resolved_at, created_at)
       values ($1, $2, $3, $4, $5, $6, null, null, $7)`,
      [
        "rep-ana",
        "topico-1",
        null,
        "u-001",
        "Spam",
        "open",
        "2026-12-01T00:00:00.000Z",
      ],
    );

    const erased = await eraseAccount(db, "u-001");

    expect(erased.notificationsDeleted).toBe(1);
    expect(erased.reportsAnonymized).toBe(1);

    const notifs = await db.query(
      `select id from forum_notifications where user_id = $1`,
      ["u-001"],
    );
    expect(notifs.rowCount).toBe(0);

    const notifsBruno = await db.query(
      `select id from forum_notifications where user_id = $1`,
      ["u-002"],
    );
    expect(notifsBruno.rowCount).toBe(1);

    const reports = await db.query(
      `select reporter_user_id from forum_reports where id = $1`,
      ["rep-ana"],
    );
    expect(reports.rows[0].reporter_user_id).toBeNull();
  });

  it("apaga preferências de notificação e mutes de tópico do utilizador eliminado", async () => {
    const { db } = await setup();
    await seed(db, "u-001", "ana", "Ana");
    await seed(db, "u-002", "bruno", "Bruno");

    await db.query(
      `insert into forum_notification_preferences
        (user_id, notify_replies, notify_mentions, notify_moderation, updated_at)
       values ($1, true, true, true, $2)`,
      ["u-001", "2026-12-01T00:00:00.000Z"],
    );
    await db.query(
      `insert into forum_notification_preferences
        (user_id, notify_replies, notify_mentions, notify_moderation, updated_at)
       values ($1, false, true, true, $2)`,
      ["u-002", "2026-12-01T00:00:00.000Z"],
    );
    await db.query(
      `insert into forum_thread_mutes (user_id, thread_slug, created_at)
       values ($1, 'slug-ana', $2)`,
      ["u-001", "2026-12-01T00:00:00.000Z"],
    );
    await db.query(
      `insert into forum_thread_mutes (user_id, thread_slug, created_at)
       values ($1, 'slug-bruno', $2)`,
      ["u-002", "2026-12-01T00:00:00.000Z"],
    );
    await db.query(
      `insert into forum_thread_bookmarks (user_id, thread_slug, created_at)
       values ($1, 'slug-ana', $2)`,
      ["u-001", "2026-12-01T00:00:00.000Z"],
    );
    await db.query(
      `insert into forum_thread_bookmarks (user_id, thread_slug, created_at)
       values ($1, 'slug-bruno', $2)`,
      ["u-002", "2026-12-01T00:00:00.000Z"],
    );

    const erased = await eraseAccount(db, "u-001");

    expect(erased.preferencesDeleted).toBe(1);
    expect(erased.mutesDeleted).toBe(1);
    expect(erased.bookmarksDeleted).toBe(1);
    expect(erased.profileExtrasCleared).toBe(1);

    const prefs = await db.query(
      `select id from forum_notification_preferences where user_id = $1`,
      ["u-001"],
    );
    expect(prefs.rowCount).toBe(0);

    const mutes = await db.query(
      `select id from forum_thread_mutes where user_id = $1`,
      ["u-001"],
    );
    expect(mutes.rowCount).toBe(0);

    const bookmarks = await db.query(
      `select id from forum_thread_bookmarks where user_id = $1`,
      ["u-001"],
    );
    expect(bookmarks.rowCount).toBe(0);

    // u-002 permanece intacto
    const prefsBruno = await db.query(
      `select id from forum_notification_preferences where user_id = $1`,
      ["u-002"],
    );
    expect(prefsBruno.rowCount).toBe(1);

    const mutesBruno = await db.query(
      `select id from forum_thread_mutes where user_id = $1`,
      ["u-002"],
    );
    expect(mutesBruno.rowCount).toBe(1);

    const bookmarksBruno = await db.query(
      `select id from forum_thread_bookmarks where user_id = $1`,
      ["u-002"],
    );
    expect(bookmarksBruno.rowCount).toBe(1);
  });

  it("não regista preferências nem mutes quando não existem registos", async () => {
    const { db } = await setup();

    const erased = await eraseAccount(db, "u-001");

    expect(erased.preferencesDeleted).toBe(0);
    expect(erased.mutesDeleted).toBe(0);
    expect(erased.bookmarksDeleted).toBe(0);
    expect(erased.profileExtrasCleared).toBe(1);
  });
});
