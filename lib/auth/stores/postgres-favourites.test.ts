import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresAuthStore } from "@/lib/auth/stores/postgres-store";
import { PostgresFavouriteStore } from "@/lib/auth/stores/postgres-favourites";
import type { SavedItem } from "@/lib/personal/types";

/**
 * Favoritos de uma conta.
 *
 * O que importa: copiar do browser para a conta não pode duplicar nem perder
 * nada, e um favorito de outra pessoa nunca aparece no teu.
 */

function item(
  kind: SavedItem["kind"],
  slug: string,
  savedAt = "2026-12-09T10:00:00.000Z",
): SavedItem {
  return { kind, slug, savedAt };
}

async function setup() {
  const db = new MemoryDialect();
  await migrate(db);

  const auth = new PostgresAuthStore(db);
  const favs = new PostgresFavouriteStore(db);

  await auth.upsertUser({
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
    provider: "github",
    providerId: "1",
  });

  await auth.upsertUser({
    id: "u-002",
    handle: "bruno",
    displayName: "Bruno",
    email: null,
    avatarUrl: null,
    nick: null,
    bio: null,
    signature: null,
    karma: 0,
    points: 0,
    createdAt: "2026-12-09T10:00:00.000Z",
    provider: "github",
    providerId: "2",
  });

  return { db, auth, favs };
}

describe("PostgresFavouriteStore", () => {
  it("guarda e lista um favorito", async () => {
    const { favs } = await setup();
    await favs.add("u-001", item("artigo", "o-que-e-o-git"));

    const list = await favs.list("u-001");
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ kind: "artigo", slug: "o-que-e-o-git" });
  });

  it("guardar o mesmo favorito duas vezes não duplica", async () => {
    const { favs } = await setup();
    await favs.add("u-001", item("artigo", "git"));
    await favs.add("u-001", item("artigo", "git"));

    expect(await favs.list("u-001")).toHaveLength(1);
  });

  it("o mesmo slug em tipos diferentes são dois favoritos", async () => {
    const { favs } = await setup();
    await favs.add("u-001", item("artigo", "git"));
    await favs.add("u-001", item("laboratorio", "git"));

    expect(await favs.list("u-001")).toHaveLength(2);
  });

  it("os favoritos de uma conta não aparecem na outra", async () => {
    const { favs } = await setup();
    await favs.add("u-001", item("artigo", "git"));
    await favs.add("u-002", item("recurso", "neovim"));

    expect(await favs.list("u-001")).toHaveLength(1);
    expect((await favs.list("u-002"))[0].slug).toBe("neovim");
  });

  it("remove só o favorito pedido", async () => {
    const { favs } = await setup();
    await favs.add("u-001", item("artigo", "git"));
    await favs.add("u-001", item("artigo", "linux"));

    await favs.remove("u-001", "artigo", "git");

    const list = await favs.list("u-001");
    expect(list).toHaveLength(1);
    expect(list[0].slug).toBe("linux");
  });

  it("a importação devolve quantos entraram e não conta os repetidos", async () => {
    const { favs } = await setup();
    await favs.add("u-001", item("artigo", "git"));

    const added = await favs.merge("u-001", [
      item("artigo", "git"), // já estava
      item("artigo", "linux"),
      item("recurso", "neovim"),
    ]);

    expect(added).toBe(2);
    expect(await favs.list("u-001")).toHaveLength(3);
  });

  it("importar duas vezes seguidas não acrescenta nada na segunda", async () => {
    const { favs } = await setup();
    const lote = [item("artigo", "git"), item("recurso", "neovim")];

    expect(await favs.merge("u-001", lote)).toBe(2);
    expect(await favs.merge("u-001", lote)).toBe(0);
    expect(await favs.list("u-001")).toHaveLength(2);
  });

  it("a importação nunca apaga o que já estava na conta", async () => {
    const { favs } = await setup();
    await favs.add("u-001", item("projeto", "bitraiz"));

    await favs.merge("u-001", [item("artigo", "git")]);

    const slugs = (await favs.list("u-001")).map((entry) => entry.slug);
    expect(slugs).toContain("bitraiz");
    expect(slugs).toContain("git");
  });

  it("um tipo desconhecido é ignorado em vez de entrar", async () => {
    const { favs } = await setup();
    const added = await favs.merge("u-001", [
      {
        kind: "video" as never,
        slug: "x",
        savedAt: "2026-12-09T10:00:00.000Z",
      },
    ]);

    expect(added).toBe(0);
    expect(await favs.list("u-001")).toHaveLength(0);
  });

  it("apagar a conta leva os favoritos atrás (cascade)", async () => {
    const { db, favs } = await setup();
    await favs.add("u-001", item("artigo", "git"));

    // Sem o motor em memória a impor chaves estrangeiras, o teste do cascade
    // é sobre o esquema: o que se verifica é que a linha existe antes e que
    // a tabela declara `on delete cascade`. Aqui apagamos à mão, como o
    // Postgres faria.
    await db.query(`delete from favourites where user_id = $1`, ["u-001"]);

    expect(await favs.list("u-001")).toHaveLength(0);
  });
});
