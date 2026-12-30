import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresAuthStore } from "@/lib/auth/stores/postgres-store";
import type { StoredUser } from "@/lib/auth/types";
import type { Session } from "@/lib/auth/types";

/**
 * Contas e sessões, contra o esquema real migrado no motor em memória.
 *
 * O que se testa aqui não é o Postgres — é a lógica que, estando errada, ou
 * deixa entrar quem não deve ou impede de entrar quem deve.
 */

function user(overrides: Partial<StoredUser> = {}): StoredUser {
  return {
    id: "u-001",
    handle: "ana",
    nick: null,
    displayName: "Ana Silva",
    email: "ana@example.com",
    avatarUrl: "https://avatars.example/ana.png",
    bio: null,
    signature: null,
    karma: 0,
    points: 0,
    createdAt: "2026-12-09T10:00:00.000Z",
    provider: "github",
    providerId: "4242",
    ...overrides,
  };
}

function session(overrides: Partial<Session> = {}): Session {
  return {
    token: "token-abc",
    userId: "u-001",
    createdAt: "2026-12-09T10:00:00.000Z",
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    ...overrides,
  };
}

async function store() {
  const db = new MemoryDialect();
  await migrate(db);
  return new PostgresAuthStore(db);
}

describe("PostgresAuthStore", () => {
  it("cria a conta no primeiro login e encontra-a pelo id do provedor", async () => {
    const auth = await store();
    expect(await auth.findUserByProvider("github", "4242")).toBeNull();

    const created = await auth.upsertUser(user());
    expect(created.handle).toBe("ana");

    const found = await auth.findUserByProvider("github", "4242");
    expect(found?.id).toBe("u-001");
    expect(found?.displayName).toBe("Ana Silva");
  });

  it("um segundo login atualiza o perfil e não duplica a conta", async () => {
    const auth = await store();
    await auth.upsertUser(user());

    const updated = await auth.upsertUser(
      user({ id: "id-novo-ignorado", displayName: "Ana S.", avatarUrl: null }),
    );

    // O id da conta existente manda: um login nunca cria uma segunda conta.
    expect(updated.id).toBe("u-001");
    expect(updated.displayName).toBe("Ana S.");
    expect(updated.avatarUrl).toBeNull();

    const found = await auth.findUserByProvider("github", "4242");
    expect(found?.displayName).toBe("Ana S.");
  });

  it("um handle ocupado ganha sufixo em vez de falhar o login", async () => {
    const auth = await store();
    await auth.upsertUser(user({ id: "u-001", providerId: "1" }));

    const second = await auth.upsertUser(
      user({ id: "u-002", providerId: "2", handle: "ana" }),
    );

    expect(second.handle).toBe("ana-2");
    expect(await auth.findUserById("u-002")).not.toBeNull();
  });

  it("aceita uma conta sem e-mail (o GitHub nem sempre dá um)", async () => {
    const auth = await store();
    const created = await auth.upsertUser(user({ email: null }));
    expect(created.email).toBeNull();
    expect((await auth.findUserById("u-001"))?.email).toBeNull();
  });

  it("a sessão criada é encontrada e sobrevive à leitura", async () => {
    const auth = await store();
    await auth.upsertUser(user());

    await auth.createSession(session());
    const found = await auth.findSession("token-abc");

    expect(found?.userId).toBe("u-001");
    expect(found?.token).toBe("token-abc");
  });

  it("uma sessão expirada não é encontrada", async () => {
    const auth = await store();
    await auth.upsertUser(user());

    await auth.createSession(
      session({
        token: "expirado",
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      }),
    );

    expect(await auth.findSession("expirado")).toBeNull();
  });

  it("terminar sessão apaga só aquele token", async () => {
    const auth = await store();
    await auth.upsertUser(user());

    await auth.createSession(session({ token: "a" }));
    await auth.createSession(session({ token: "b" }));

    await auth.deleteSession("a");

    expect(await auth.findSession("a")).toBeNull();
    expect(await auth.findSession("b")).not.toBeNull();
  });

  it("terminar sessão em todo o lado apaga as do utilizador e mais nenhuma", async () => {
    const auth = await store();
    await auth.upsertUser(user({ id: "u-001", providerId: "1" }));
    await auth.upsertUser(
      user({ id: "u-002", providerId: "2", handle: "bruno" }),
    );

    await auth.createSession(session({ token: "a", userId: "u-001" }));
    await auth.createSession(session({ token: "b", userId: "u-001" }));
    await auth.createSession(session({ token: "c", userId: "u-002" }));

    const apagadas = await auth.deleteSessionsForUser("u-001");
    expect(apagadas).toBe(2);

    expect(await auth.findSession("a")).toBeNull();
    expect(await auth.findSession("b")).toBeNull();
    expect(await auth.findSession("c")).not.toBeNull();
  });

  it("um id de utilizador inexistente devolve null", async () => {
    const auth = await store();
    expect(await auth.findUserById("nao-existe")).toBeNull();
  });
});
