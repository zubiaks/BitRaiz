import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresAuthStore } from "@/lib/auth/stores/postgres-store";
import { PostgresFavouriteStore } from "@/lib/auth/stores/postgres-favourites";
import {
  DELETED_MEMBER,
  eraseAccount,
} from "@/lib/auth/stores/postgres-account";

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

  await favs.add("u-001", { kind: "artigo", slug: "git", savedAt: ANA.createdAt });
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

  it("apagar uma conta que já não existe não é um erro", async () => {
    const { db } = await setup();

    const erased = await eraseAccount(db, "nao-existe");

    expect(erased.user).toBe(false);
    expect(erased.sessions).toBe(0);
    expect(erased.favourites).toBe(0);
  });
});
