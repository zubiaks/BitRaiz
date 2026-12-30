import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresAuthStore } from "@/lib/auth/stores/postgres-store";
import { PostgresSpaceStore } from "@/lib/spaces/stores/postgres-spaces";

/**
 * Espaços (Anel 3).
 *
 * O que se testa aqui é a única coisa que não pode falhar: **quem não é membro
 * não vê nada.** Um espaço fechado que se abre por um método esquecido é pior
 * do que não ter espaços.
 */

const GESTOR = {
  id: "u-001",
  handle: "ana",
  displayName: "Ana",
  email: null,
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

const MEMBRO = {
  ...GESTOR,
  id: "u-002",
  handle: "bruno",
  displayName: "Bruno",
  providerId: "2",
};

const ESTRANHO = {
  ...GESTOR,
  id: "u-003",
  handle: "carla",
  displayName: "Carla",
  providerId: "3",
};

async function setup() {
  const db = new MemoryDialect();
  await migrate(db);

  const auth = new PostgresAuthStore(db);
  for (const user of [GESTOR, MEMBRO, ESTRANHO]) await auth.upsertUser(user);

  await db.query(
    `insert into spaces (id, slug, name, description) values ($1, $2, $3, $4)`,
    ["s-001", "cet-redes", "CET Redes 2026/27", "Turma de redes"],
  );

  await db.query(
    `insert into space_members (space_id, user_id, role) values ($1, $2, $3)`,
    ["s-001", "u-001", "gestor"],
  );
  await db.query(
    `insert into space_members (space_id, user_id, role) values ($1, $2, $3)`,
    ["s-001", "u-002", "membro"],
  );

  return { db, spaces: new PostgresSpaceStore(db) };
}

describe("PostgresSpaceStore", () => {
  it("um membro encontra o espaço pelo slug", async () => {
    const { spaces } = await setup();
    const view = await spaces.findSpaceFor("u-002", "cet-redes");

    expect(view?.space.name).toBe("CET Redes 2026/27");
    expect(view?.role).toBe("membro");
  });

  it("quem não é membro não encontra o espaço — nem sabe que existe", async () => {
    const { spaces } = await setup();

    expect(await spaces.findSpaceFor("u-003", "cet-redes")).toBeNull();
    expect(await spaces.listMaterials("u-003", "s-001")).toBeNull();
    expect(await spaces.listSpacesFor("u-003")).toHaveLength(0);
  });

  it("um slug inexistente devolve null, não um erro", async () => {
    const { spaces } = await setup();
    expect(await spaces.findSpaceFor("u-001", "nao-existe")).toBeNull();
  });

  it("só o gestor publica", async () => {
    const { spaces } = await setup();

    const material = {
      slug: "aula-1",
      title: "Aula 1",
      body: "Conteúdo",
      published: true,
    };

    expect(await spaces.createMaterial("u-002", "s-001", material)).toBeNull();
    expect(await spaces.createMaterial("u-003", "s-001", material)).toBeNull();

    const criado = await spaces.createMaterial("u-001", "s-001", material);
    expect(criado?.slug).toBe("aula-1");
  });

  it("um membro vê os materiais publicados, não os rascunhos", async () => {
    const { spaces } = await setup();

    await spaces.createMaterial("u-001", "s-001", {
      slug: "publicado",
      title: "Publicado",
      body: "x",
      published: true,
    });
    await spaces.createMaterial("u-001", "s-001", {
      slug: "rascunho",
      title: "Rascunho",
      body: "x",
      published: false,
    });

    const doMembro = await spaces.listMaterials("u-002", "s-001");
    expect(doMembro?.map((item) => item.slug)).toEqual(["publicado"]);

    const doGestor = await spaces.listMaterials("u-001", "s-001");
    expect(doGestor).toHaveLength(2);
  });

  it("um convite válido mete a pessoa no espaço", async () => {
    const { db, spaces } = await setup();

    await db.query(
      `insert into space_invites (code, space_id, role, max_uses) values ($1, $2, $3, $4)`,
      ["convite-abc", "s-001", "membro", 1],
    );

    const resultado = await spaces.redeemInvite("u-003", "convite-abc");
    expect(resultado?.space.slug).toBe("cet-redes");
    expect(resultado?.role).toBe("membro");

    expect(await spaces.findSpaceFor("u-003", "cet-redes")).not.toBeNull();
  });

  it("um convite usado até ao limite deixa de servir", async () => {
    const { db, spaces } = await setup();

    await db.query(
      `insert into space_invites (code, space_id, role, max_uses, uses) values ($1, $2, $3, $4, $5)`,
      ["gasto", "s-001", "membro", 1, 1],
    );

    expect(await spaces.redeemInvite("u-003", "gasto")).toBeNull();
  });

  it("um convite expirado não serve", async () => {
    const { db, spaces } = await setup();

    await db.query(
      `insert into space_invites (code, space_id, role, max_uses, expires_at)
       values ($1, $2, $3, $4, $5)`,
      ["velho", "s-001", "membro", 5, new Date(Date.now() - 60_000)],
    );

    expect(await spaces.redeemInvite("u-003", "velho")).toBeNull();
  });

  it("um convite desconhecido não serve", async () => {
    const { spaces } = await setup();
    expect(await spaces.redeemInvite("u-003", "inventado")).toBeNull();
  });

  it("usar um convite quando já se é membro não o gasta", async () => {
    const { db, spaces } = await setup();

    await db.query(
      `insert into space_invites (code, space_id, role, max_uses) values ($1, $2, $3, $4)`,
      ["repetido", "s-001", "membro", 1],
    );

    await spaces.redeemInvite("u-002", "repetido");

    const { rows } = await db.query(
      `select uses from space_invites where code = $1`,
      ["repetido"],
    );
    expect(Number(rows[0].uses)).toBe(0);
  });
});
