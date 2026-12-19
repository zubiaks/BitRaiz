import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import type { Dialect, SqlValue } from "@/lib/db/dialect";
import { PostgresIdentityStore } from "@/lib/auth/stores/postgres-identity";
import { hashSessionToken } from "@/lib/auth/tokens";

class SerializingDialect implements Dialect {
  readonly kind = "memory";
  private tail: Promise<unknown> = Promise.resolve();

  constructor(private readonly inner: MemoryDialect) {}

  query(sql: string, params: SqlValue[] = []) {
    return this.inner.query(sql, params);
  }

  transaction<T>(fn: (tx: Dialect) => Promise<T>): Promise<T> {
    const result = this.tail.then(
      () => this.inner.transaction(fn),
      () => this.inner.transaction(fn),
    );
    this.tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  async close(): Promise<void> {
    await this.inner.close();
  }
}

/**
 * Identidades, sessões (hashadas) e desafios contra o esquema migrado no
 * motor em memória. O que se testa é a lógica: quem deve entrar entra, quem
 * não deve não entra, e o token bruto nunca fica na tabela.
 */

async function store() {
  const db = new MemoryDialect();
  await migrate(db);
  return new PostgresIdentityStore(db);
}

describe("PostgresIdentityStore", () => {
  it("cria uma identidade e encontra-a pelo provedor + subject", async () => {
    const identity = await store();
    const created = await identity.createIdentity(
      "user-1",
      "github",
      "4242",
      "ana@example.com",
    );

    expect(created.id).toBeTruthy();
    const found = await identity.findIdentityByProvider("github", "4242");
    expect(found?.userId).toBe("user-1");
    expect(found?.emailNormalized).toBe("ana@example.com");
  });

  it("encontra uma identidade pelo email normalizado", async () => {
    const identity = await store();
    // O chamador normaliza antes de guardar (o resolveAuthOrLink faz isto).
    await identity.createIdentity("user-1", "github", "1", "ana@exemplo.pt");

    const found = await identity.findIdentityByEmail("ana@exemplo.pt");
    expect(found?.userId).toBe("user-1");
  });

  it("uma identidade sem subject continua findável pelo email", async () => {
    const identity = await store();
    const created = await identity.createIdentity(
      "user-2",
      "magic_link",
      null,
      "bob@example.com",
    );
    expect(created.providerSubject).toBe("");

    const found = await identity.findIdentityByEmail("bob@example.com");
    expect(found?.userId).toBe("user-2");
  });

  it("a sessão guarda o hash, não o token bruto", async () => {
    const identity = await store();
    const token = "token-bruto-secreto";
    const tokenHash = hashSessionToken(token);

    await identity.createSession(
      "user-1",
      null,
      "github",
      tokenHash,
      new Date(Date.now() + 60_000).toISOString(),
    );

    const found = await identity.findSession(tokenHash);
    expect(found?.userId).toBe("user-1");
    expect(found?.expiresAt).toBeTruthy();
  });

  it("uma sessão expirada não é encontrada", async () => {
    const identity = await store();
    const tokenHash = hashSessionToken("expirado");

    await identity.createSession(
      "user-1",
      null,
      "github",
      tokenHash,
      new Date(Date.now() - 1000).toISOString(),
    );

    expect(await identity.findSession(tokenHash)).toBeNull();
  });

  it("deleteSessionById revoga só aquela sessão", async () => {
    const db = new MemoryDialect();
    await migrate(db);
    const identity = new PostgresIdentityStore(db);
    const hashA = hashSessionToken("a");
    const hashB = hashSessionToken("b");

    await identity.createSession(
      "user-1",
      null,
      "github",
      hashA,
      new Date(Date.now() + 60_000).toISOString(),
    );
    await identity.createSession(
      "user-1",
      null,
      "github",
      hashB,
      new Date(Date.now() + 60_000).toISOString(),
    );

    const sessions = await identity.listSessionsForUser("user-1");
    expect(sessions).toHaveLength(2);

    const { rows } = await db.query(
      `select id from auth_sessions where token_hash = $1`,
      [hashA],
    );
    const targetId = String(rows[0].id);
    await identity.deleteSessionById(targetId);

    expect(await identity.listSessionsForUser("user-1")).toHaveLength(1);
    expect(await identity.findSession(hashA)).toBeNull();
    expect(await identity.findSession(hashB)).not.toBeNull();
  });

  it("listSessionsForUser devolve só as sessões ativas do utilizador", async () => {
    const identity = await store();
    await identity.createSession(
      "user-1",
      null,
      "github",
      hashSessionToken("u1"),
      new Date(Date.now() + 60_000).toISOString(),
    );
    await identity.createSession(
      "user-2",
      null,
      "github",
      hashSessionToken("u2"),
      new Date(Date.now() + 60_000).toISOString(),
    );

    const sessions = await identity.listSessionsForUser("user-1");
    expect(sessions).toHaveLength(1);
    expect(sessions[0].userId).toBe("user-1");
  });

  it("cria um desafio e o encontra por id + token hash", async () => {
    const identity = await store();
    const token = "token-desafio";
    const tokenHash = hashSessionToken(token);

    const challenge = await identity.createLinkChallenge(
      "user-1",
      "github",
      null,
      "ana@example.com",
      tokenHash,
      new Date(Date.now() + 600_000).toISOString(),
    );

    expect(challenge.id).toBeTruthy();
    const found = await identity.findLinkChallenge(challenge.id, tokenHash);
    expect(found?.userId).toBe("user-1");
    expect(found?.targetEmail).toBe("ana@example.com");
  });

  it("um desafio com token errado não é encontrado", async () => {
    const identity = await store();
    const challenge = await identity.createLinkChallenge(
      "user-1",
      "github",
      null,
      null,
      hashSessionToken("certo"),
      new Date(Date.now() + 600_000).toISOString(),
    );

    expect(
      await identity.findLinkChallenge(
        challenge.id,
        hashSessionToken("errado"),
      ),
    ).toBeNull();
  });

  it("consumir um desafio marca consumedAt", async () => {
    const identity = await store();
    const challenge = await identity.createLinkChallenge(
      "user-1",
      "github",
      null,
      null,
      hashSessionToken("token"),
      new Date(Date.now() + 600_000).toISOString(),
    );

    await identity.consumeLinkChallenge(challenge.id);

    const found = await identity.findLinkChallenge(
      challenge.id,
      hashSessionToken("token"),
    );
    expect(found?.consumedAt).toBeTruthy();
  });

  it("deleteSessionsForUser apaga as do utilizador e mais nenhuma", async () => {
    const identity = await store();
    await identity.createSession(
      "user-1",
      null,
      "github",
      hashSessionToken("a"),
      new Date(Date.now() + 60_000).toISOString(),
    );
    await identity.createSession(
      "user-1",
      null,
      "github",
      hashSessionToken("b"),
      new Date(Date.now() + 60_000).toISOString(),
    );
    await identity.createSession(
      "user-2",
      null,
      "github",
      hashSessionToken("c"),
      new Date(Date.now() + 60_000).toISOString(),
    );

    const apagadas = await identity.deleteSessionsForUser("user-1");
    expect(apagadas).toBe(2);
    expect(await identity.listSessionsForUser("user-1")).toHaveLength(0);
    expect(await identity.listSessionsForUser("user-2")).toHaveLength(1);
  });
});

describe("PostgresIdentityStore.deleteIdentity", () => {
  it("remove uma identidade quando ainda há outras", async () => {
    const identity = await store();
    await identity.createIdentity("user-1", "github", "111", "a@x.pt");
    await identity.createIdentity("user-1", "gitlab", "222", "b@x.pt");

    const gh = (await identity.findIdentityByProvider("github", "111"))!;
    const result = await identity.deleteIdentity(gh.id, "user-1");

    expect(result).toEqual({ ok: true });
    expect(await identity.findIdentityById(gh.id)).toBeNull();
    expect(
      await identity.findIdentityByProvider("gitlab", "222"),
    ).not.toBeNull();
  });

  it("recusa remover o último método (last_method)", async () => {
    const identity = await store();
    await identity.createIdentity("user-1", "github", "111", "a@x.pt");

    const gh = (await identity.findIdentityByProvider("github", "111"))!;
    const result = await identity.deleteIdentity(gh.id, "user-1");

    expect(result).toEqual({ ok: false, reason: "last_method" });
    expect(await identity.findIdentityById(gh.id)).not.toBeNull();
  });

  it("devolve not_found para um id que não pertence ao utilizador", async () => {
    const identity = await store();
    await identity.createIdentity("user-1", "github", "111", "a@x.pt");

    const gh = (await identity.findIdentityByProvider("github", "111"))!;
    // user-2 tenta remover a identidade de user-1.
    const result = await identity.deleteIdentity(gh.id, "user-2");

    expect(result).toEqual({ ok: false, reason: "not_found" });
    expect(await identity.findIdentityById(gh.id)).not.toBeNull();
  });

  it("devolve not_found para um id inexistente", async () => {
    const identity = await store();
    const result = await identity.deleteIdentity("nao-existe", "user-1");
    expect(result).toEqual({ ok: false, reason: "not_found" });
  });

  it("serializa duas remoções paralelas com duas identidades", async () => {
    const db = new MemoryDialect();
    await migrate(db);
    const identity = new PostgresIdentityStore(new SerializingDialect(db));

    await identity.createIdentity("user-1", "github", "111", "a@x.pt");
    await identity.createIdentity("user-1", "gitlab", "222", "b@x.pt");

    const gh = (await identity.findIdentityByProvider("github", "111"))!;
    const gl = (await identity.findIdentityByProvider("gitlab", "222"))!;

    const results = await Promise.all([
      identity.deleteIdentity(gh.id, "user-1"),
      identity.deleteIdentity(gl.id, "user-1"),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(
      results.filter((result) => !result.ok && result.reason === "last_method"),
    ).toHaveLength(1);

    const remaining = await Promise.all([
      identity.findIdentityById(gh.id),
      identity.findIdentityById(gl.id),
    ]);
    expect(remaining.filter((row) => row !== null)).toHaveLength(1);
  });

  it("regista identity.unlinked no sucesso e no bloqueio do último método", async () => {
    const db = new MemoryDialect();
    await migrate(db);
    const identity = new PostgresIdentityStore(db);

    await identity.createIdentity("user-1", "github", "111", "a@x.pt");
    await identity.createIdentity("user-1", "gitlab", "222", "b@x.pt");

    const gh = (await identity.findIdentityByProvider("github", "111"))!;
    const gl = (await identity.findIdentityByProvider("gitlab", "222"))!;

    expect(await identity.deleteIdentity(gl.id, "user-1")).toEqual({
      ok: true,
    });
    expect(await identity.deleteIdentity(gh.id, "user-1")).toEqual({
      ok: false,
      reason: "last_method",
    });

    const { rows } = await db.query(
      `select target_id, metadata from audit_events
          where action = 'identity.unlinked' and actor_id = 'user-1'
          order by created_at desc`,
    );
    expect(rows).toHaveLength(2);

    const events = rows.map((row) => {
      const metadata = JSON.parse(row.metadata as string) as {
        provider?: string;
        reason?: string;
      };
      return {
        targetId: String(row.target_id),
        provider: metadata.provider,
        reason: metadata.reason,
      };
    });
    expect(
      events.filter((event) => event.reason === "last_method_blocked"),
    ).toHaveLength(1);
    expect(events.filter((event) => event.provider === "gitlab")).toHaveLength(
      1,
    );
    expect(events.filter((event) => event.provider === "github")).toHaveLength(
      1,
    );
    expect(
      events.every(
        (event) => event.targetId === gh.id || event.targetId === gl.id,
      ),
    ).toBe(true);
  });
});
