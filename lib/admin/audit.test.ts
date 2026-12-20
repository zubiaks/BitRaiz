import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import {
  appendAuditEntry,
  clearAuditEntriesForTests,
  clearAuditEventsForTests,
  createAuditEvent,
  createMemoryAuditStore,
  createPostgresAuditStore,
  createPostgresAuditSink,
  getAuditStore,
  listAuditEntries,
  recordAudit,
  sanitizeAuditMetadata,
} from "./audit";

describe("lib/admin/audit", () => {
  beforeEach(() => {
    clearAuditEntriesForTests();
  });

  it("regista entradas por ordem mais recente primeiro e respeita o limite", () => {
    appendAuditEntry({
      action: "node.created",
      actorId: "u-admin",
      actorRole: "admin",
      targetType: "node",
      targetId: "node-1",
      summary: "Criou área NOC.",
    });

    appendAuditEntry({
      action: "role.updated",
      actorId: "u-admin",
      actorRole: "admin",
      targetType: "user",
      targetId: "u-42",
      summary: "Promoveu u-42 a mod.",
    });

    const all = listAuditEntries();
    expect(all).toHaveLength(2);
    expect(all[0].action).toBe("role.updated");
    expect(all[1].action).toBe("node.created");

    const topOne = listAuditEntries(1);
    expect(topOne).toHaveLength(1);
    expect(topOne[0].id).toBe(all[0].id);
  });

  it("corta o buffer em memória ao atingir o limite de 200 registos", () => {
    for (let i = 0; i < 215; i += 1) {
      appendAuditEntry({
        action: "thread.locked",
        actorId: "u-mod",
        actorRole: "mod",
        targetType: "thread",
        targetId: `t-${i}`,
        summary: `Bloqueou tópico ${i}.`,
      });
    }

    const entries = listAuditEntries(500);
    expect(entries).toHaveLength(200);
    expect(entries[0].targetId).toBe("t-214");
    expect(entries[199].targetId).toBe("t-15");
  });
});

describe("sanitização de metadata de auditoria", () => {
  it("redige segredos e e-mails, mantendo hashes e contadores", () => {
    const metadata = sanitizeAuditMetadata({
      email: "Ana@Exemplo.COM",
      target_email: "bob@example.com",
      password: "senha-secreta",
      password_hash: "hash-de-senha",
      session_token: "token-bruto",
      token_hash: "abc123",
      cookie: "session=abc",
      authorization: "Bearer xyz",
      nested: { refresh_token: "rt-xyz", count: 2, ok: true },
      jwt: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U",
      when: new Date("2026-01-02T03:04:05.000Z"),
      callback: () => 1,
    });

    expect(metadata.email).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(metadata.target_email).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(metadata.password).toBe("[redacted]");
    expect(metadata.password_hash).toBe("[redacted]");
    expect(metadata.session_token).toBe("[redacted]");
    expect(metadata.token_hash).toBe("abc123");
    expect(metadata.cookie).toBe("[redacted]");
    expect(metadata.authorization).toBe("[redacted]");
    expect(metadata.nested).toEqual({
      refresh_token: "[redacted]",
      count: 2,
      ok: true,
    });
    expect(metadata.jwt).toBe("[redacted]");
    expect(metadata.when).toBe("2026-01-02T03:04:05.000Z");
    expect(metadata.callback).toBeNull();
  });

  it("limita comprimento de strings e profundidade de aninhamento", () => {
    const long = `${"texto ".repeat(120)}${"x".repeat(300)}`;
    const deep = { a: { b: { c: { d: { e: { f: "profundo" } } } } } };

    const metadata = sanitizeAuditMetadata({ long, deep });

    expect(metadata.long).toHaveLength(500);
    expect(metadata.deep).toEqual({
      a: { b: { c: "[truncated]" } },
    });
  });

  it("aceita arrays e devolve objeto vazio para valores não objectos", () => {
    expect(sanitizeAuditMetadata(["a", 2, null])).toEqual({
      "0": "a",
      "1": 2,
      "2": null,
    });
    expect(sanitizeAuditMetadata("nao-e-metadata")).toEqual({});
  });
});

describe("sink de auditoria", () => {
  const databaseUrl = process.env.COMMUNITY_DATABASE_URL;

  beforeAll(() => {
    delete process.env.COMMUNITY_DATABASE_URL;
  });

  afterAll(() => {
    if (databaseUrl === undefined) delete process.env.COMMUNITY_DATABASE_URL;
    else process.env.COMMUNITY_DATABASE_URL = databaseUrl;
  });

  it("grava eventos na tabela audit_events com metadata sanitizada", async () => {
    const db = new MemoryDialect();
    await migrate(db);

    const sink = createPostgresAuditSink(db);
    await sink.write(
      createAuditEvent({
        action: "identity.linked",
        actorId: "u-1",
        actorRole: "member",
        targetType: "identity",
        targetId: "id-1",
        metadata: {
          email: "ana@example.com",
          provider: "github",
          provider_subject: "42",
          count: 1,
        },
        requestId: "req-1",
        ipHash: "ip-hash",
      }),
    );

    const { rows } = await db.query("select * from audit_events");
    expect(rows).toHaveLength(1);
    expect(rows[0].action).toBe("identity.linked");
    expect(rows[0].target_type).toBe("identity");
    expect(rows[0].request_id).toBe("req-1");
    expect(rows[0].ip_hash).toBe("ip-hash");
    expect(JSON.parse(rows[0].metadata as string)).toEqual({
      email: expect.stringMatching(/^sha256:/),
      provider: "github",
      provider_subject: "42",
      count: 1,
    });
  });

  it("regista no sink padrão e limpa nos testes", async () => {
    clearAuditEventsForTests();

    const event = await recordAudit({
      action: "account.erased",
      actorId: "u-2",
      targetType: "account",
      targetId: "acc-1",
      metadata: { email: "exemplo@example.com" },
    });

    expect(event.action).toBe("account.erased");
    expect(event.metadata.email).toMatch(/^sha256:/);
    const store = await getAuditStore();
    const current = await store.list({ limit: 1 });
    expect(current[0].id).toBe(event.id);

    clearAuditEventsForTests();
    expect(await store.list({ limit: 10 })).toHaveLength(0);
  });

  it("usa o sink injetado", async () => {
    const written: Array<{ action: string; targetId: string }> = [];
    const sink = {
      async write(event: { action: string; targetId: string }) {
        written.push(event);
      },
    };

    const event = await recordAudit(
      {
        action: "session.revoked",
        actorId: "u-3",
        targetType: "session",
        targetId: "s-1",
      },
      sink,
    );

    expect(written).toEqual([event]);
  });
});

describe("leitura e paginação de auditoria", () => {
  it("filtra por ator/alvo e pagina por offset no buffer", async () => {
    const store = createMemoryAuditStore();

    await store.write(
      createAuditEvent({
        action: "identity.linked",
        actorId: "u1",
        targetType: "identity",
        targetId: "i1",
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
    );
    await store.write(
      createAuditEvent({
        action: "session.revoked",
        actorId: "u2",
        targetType: "session",
        targetId: "s2",
        createdAt: "2026-01-01T00:01:00.000Z",
      }),
    );
    await store.write(
      createAuditEvent({
        action: "identity.unlinked",
        actorId: "u1",
        targetType: "identity",
        targetId: "i3",
        createdAt: "2026-01-01T00:02:00.000Z",
      }),
    );

    expect(
      (await store.list({ actorId: "u1", limit: 1 })).map((e) => e.targetId),
    ).toEqual(["i3"]);
    expect(
      (await store.list({ actorId: "u1", limit: 1, offset: 1 })).map(
        (e) => e.targetId,
      ),
    ).toEqual(["i1"]);
    expect((await store.list({ targetId: "s2" }))[0].action).toBe(
      "session.revoked",
    );
    expect(
      (await store.list({ limit: 2, offset: 1 })).map((e) => e.targetId),
    ).toEqual(["s2", "i1"]);
  });

  it("filtra por threadSlug no sink de memória", async () => {
    const store = createMemoryAuditStore();

    await store.write(
      createAuditEvent({
        action: "thread.locked",
        actorId: "u1",
        targetType: "thread",
        targetId: "t-ana",
        metadata: { threadSlug: "slug-ana" },
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
    );
    await store.write(
      createAuditEvent({
        action: "forum.reply_hidden",
        actorId: "u2",
        targetType: "thread",
        targetId: "t-bruno",
        metadata: { threadSlug: "slug-bruno" },
        createdAt: "2026-01-02T00:00:00.000Z",
      }),
    );

    expect(
      (await store.list({ threadSlug: "slug-ana" })).map((e) => e.targetId),
    ).toEqual(["t-ana"]);
    expect(
      (await store.list({ threadSlug: "slug-bruno" })).map((e) => e.targetId),
    ).toEqual(["t-bruno"]);
    expect(await store.list({ threadSlug: "inexistente" })).toHaveLength(0);
  });

  it("filtra por intervalo from/to no sink de memória", async () => {
    const store = createMemoryAuditStore();

    await store.write(
      createAuditEvent({
        action: "thread.locked",
        actorId: "u1",
        targetType: "thread",
        targetId: "t-1",
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
    );
    await store.write(
      createAuditEvent({
        action: "forum.reply_hidden",
        actorId: "u2",
        targetType: "thread",
        targetId: "r-2",
        createdAt: "2026-01-02T00:00:00.000Z",
      }),
    );

    expect(
      (await store.list({ from: "2026-01-02T00:00:00.000Z" })).map(
        (e) => e.targetId,
      ),
    ).toEqual(["r-2"]);
    expect(
      (await store.list({ to: "2026-01-01T23:59:59.999Z" })).map(
        (e) => e.targetId,
      ),
    ).toEqual(["t-1"]);
    expect(await store.list({ from: "2026-01-03T00:00:00.000Z" })).toHaveLength(
      0,
    );
  });

  it("lê da tabela audit_events com filtros, offset e metadata sanitizada", async () => {
    const db = new MemoryDialect();
    await migrate(db);
    const store = createPostgresAuditStore(db);

    await store.write(
      createAuditEvent({
        action: "identity.linked",
        actorId: "u1",
        targetType: "identity",
        targetId: "i1",
        metadata: { email: "ana@example.com" },
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
    );
    await store.write(
      createAuditEvent({
        action: "session.revoked",
        actorId: "u2",
        targetType: "session",
        targetId: "s2",
        createdAt: "2026-01-01T00:01:00.000Z",
      }),
    );

    const rows = await store.list({ actorId: "u1", limit: 1, offset: 0 });
    expect(rows).toHaveLength(1);
    expect(rows[0].targetId).toBe("i1");
    expect(rows[0].metadata.email).toMatch(/^sha256:/);

    expect(
      (await store.list({ limit: 1, offset: 1 })).map((e) => e.targetId),
    ).toEqual(["i1"]);
  });
});
