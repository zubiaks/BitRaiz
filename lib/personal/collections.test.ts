import { describe, expect, it } from "vitest";
import {
  addToCollection,
  createCollection,
  deleteCollection,
  removeFromCollection,
  renameCollection,
} from "@/lib/personal/store";
import {
  EMPTY_STATE,
  normaliseCollection,
  type PersonalState,
} from "@/lib/personal/types";

/**
 * Constrói um estado com uma coleção, sem passar por `createCollection` —
 * o id é determinístico para os testes poderem referi-lo. A `Date.now()`
 * e o `Math.random()` do gerador real tornariam os testes dependentes do
 * relógio.
 */
function stateWithCollection(name = "A minha stack"): {
  state: PersonalState;
  id: string;
} {
  const id = "col_test_0001";
  return {
    state: {
      ...EMPTY_STATE,
      collections: [
        { id, name, items: [], createdAt: "2026-12-12T10:00:00.000Z" },
      ],
    },
    id,
  };
}

describe("coleções — criação", () => {
  it("começa sem coleções", () => {
    expect(EMPTY_STATE.collections).toEqual([]);
  });

  it("criar uma coleção guarda o nome com trim", () => {
    const state = createCollection(EMPTY_STATE, "  A minha stack  ");
    const [collection] = state.collections;

    expect(state.collections).toHaveLength(1);
    expect(collection.name).toBe("A minha stack");
    expect(collection.items).toEqual([]);
    expect(collection.id).toMatch(/^col_\d+_[a-z0-9]+$/);
    expect(collection.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("nome vazio (ou só espaços) não cria coleção", () => {
    expect(createCollection(EMPTY_STATE, "").collections).toHaveLength(0);
    expect(createCollection(EMPTY_STATE, "   ").collections).toHaveLength(0);
    expect(createCollection(EMPTY_STATE, "\t\n").collections).toHaveLength(0);
  });

  it("duas coleções com nomes iguais são permitidas (o id distingue)", () => {
    const first = createCollection(EMPTY_STATE, "Favoritos");
    const second = createCollection(first, "Favoritos");

    expect(second.collections).toHaveLength(2);
    expect(second.collections[0]?.id).not.toBe(second.collections[1]?.id);
  });

  it("cap de 50: a 51.ª não entra", () => {
    let state = EMPTY_STATE;
    for (let i = 0; i < 50; i += 1) {
      state = createCollection(state, `Coleção ${i}`);
    }
    expect(state.collections).toHaveLength(50);

    const blocked = createCollection(state, "A 51.ª");
    expect(blocked.collections).toHaveLength(50);
    expect(blocked.collections.some((c) => c.name === "A 51.ª")).toBe(false);
  });
});

describe("coleções — eliminação", () => {
  it("apaga a coleção pelo id", () => {
    const { state, id } = stateWithCollection();
    const next = deleteCollection(state, id);

    expect(next.collections).toEqual([]);
  });

  it("apagar um id que não existe não muda nada", () => {
    const { state } = stateWithCollection();
    const next = deleteCollection(state, "col_nao_existe");

    expect(next).toBe(state);
  });

  it("apagar uma coleção não toca nos favoritos", () => {
    const { state, id } = stateWithCollection();
    const withFav: PersonalState = {
      ...state,
      favourites: [
        { kind: "artigo", slug: "linux/x", savedAt: "2026-12-01T00:00:00Z" },
      ],
    };
    const next = deleteCollection(withFav, id);

    expect(next.favourites).toEqual(withFav.favourites);
  });
});

describe("coleções — renomeação", () => {
  it("renomeia com trim", () => {
    const { state, id } = stateWithCollection("Antigo nome");
    const next = renameCollection(state, id, "  Novo nome  ");

    expect(next.collections[0]?.name).toBe("Novo nome");
  });

  it("nome vazio não renomeia", () => {
    const { state, id } = stateWithCollection("Original");
    const next = renameCollection(state, id, "   ");

    expect(next).toBe(state);
  });

  it("id inexistente não renomeia nada", () => {
    const { state } = stateWithCollection("Original");
    const next = renameCollection(state, "col_nao_existe", "Novo");

    expect(next).toBe(state);
  });

  it("dois nomes iguais são permitidos após renomeação", () => {
    const a = createCollection(EMPTY_STATE, "A");
    const b = createCollection(a, "B");
    const bId = b.collections[1]!.id;

    const next = renameCollection(b, bId, "A");
    expect(next.collections.filter((c) => c.name === "A")).toHaveLength(2);
  });
});

describe("coleções — adicionar itens", () => {
  it("adiciona um par (kind, slug) ao fim da coleção", () => {
    const { state, id } = stateWithCollection();
    const next = addToCollection(state, id, "artigo", "linux/comandos");
    const items = next.collections[0]!.items;

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      kind: "artigo",
      slug: "linux/comandos",
    });
    expect(items[0]?.savedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("duplicado (mesmo kind + slug) é no-op", () => {
    const { state, id } = stateWithCollection();
    const once = addToCollection(state, id, "artigo", "linux/comandos");
    const twice = addToCollection(once, id, "artigo", "linux/comandos");

    expect(twice.collections[0]!.items).toHaveLength(1);
    expect(twice).toBe(once);
  });

  it("mesmo slug com kind diferente é permitido", () => {
    const { state, id } = stateWithCollection();
    const next = addToCollection(
      addToCollection(state, id, "artigo", "x"),
      id,
      "recurso",
      "x",
    );

    expect(next.collections[0]!.items).toHaveLength(2);
  });

  it("adicionar a uma coleção que não existe é no-op", () => {
    const { state } = stateWithCollection();
    const next = addToCollection(state, "col_nao_existe", "artigo", "x");

    expect(next).toBe(state);
  });

  it("cap de 100 itens por coleção", () => {
    const { state, id } = stateWithCollection();
    let next = state;
    for (let i = 0; i < 100; i += 1) {
      next = addToCollection(next, id, "artigo", `artigo-${i}`);
    }
    expect(next.collections[0]!.items).toHaveLength(100);

    const blocked = addToCollection(next, id, "artigo", "o-101");
    expect(blocked.collections[0]!.items).toHaveLength(100);
  });
});

describe("coleções — remover itens", () => {
  it("remove o par (kind, slug) da coleção", () => {
    const { state, id } = stateWithCollection();
    const withItem = addToCollection(state, id, "artigo", "linux/comandos");
    const next = removeFromCollection(withItem, id, "artigo", "linux/comandos");

    expect(next.collections[0]!.items).toEqual([]);
  });

  it("remover um item que não existe é no-op", () => {
    const { state, id } = stateWithCollection();
    const withItem = addToCollection(state, id, "artigo", "linux/comandos");
    const next = removeFromCollection(withItem, id, "artigo", "outro");

    expect(next).toBe(withItem);
  });

  it("remover de uma coleção que não existe é no-op", () => {
    const { state } = stateWithCollection();
    const next = removeFromCollection(
      state,
      "col_nao_existe",
      "artigo",
      "linux/comandos",
    );

    expect(next).toBe(state);
  });
});

describe("normaliseCollection", () => {
  it("aceita uma coleção válida", () => {
    const input = {
      id: "col_1",
      name: "A minha stack",
      items: [
        { kind: "artigo", slug: "linux/comandos", savedAt: "2026-12-12" },
      ],
      createdAt: "2026-12-12T10:00:00Z",
    };
    const result = normaliseCollection(input);

    expect(result).not.toBeNull();
    expect(result?.id).toBe("col_1");
    expect(result?.name).toBe("A minha stack");
    expect(result?.items).toHaveLength(1);
  });

  it("devolve null sem id", () => {
    expect(normaliseCollection({ name: "x" })).toBeNull();
  });

  it("devolve null com nome vazio depois do trim", () => {
    expect(normaliseCollection({ id: "col_1", name: "   " })).toBeNull();
  });

  it("normaliza o nome com trim", () => {
    const result = normaliseCollection({ id: "col_1", name: "  Stack  " });
    expect(result?.name).toBe("Stack");
  });

  it("filtra items inválidos, mantendo os válidos", () => {
    const result = normaliseCollection({
      id: "col_1",
      name: "Stack",
      items: [
        { kind: "artigo", slug: "a" },
        { kind: "invalido", slug: "b" },
        { slug: "c" },
        null,
        { kind: "recurso", slug: "d" },
      ],
    });

    expect(result?.items).toHaveLength(2);
    expect(result?.items.map((i) => i.slug)).toEqual(["a", "d"]);
  });

  it("devolve null se não for objecto", () => {
    expect(normaliseCollection(null)).toBeNull();
    expect(normaliseCollection(undefined)).toBeNull();
    expect(normaliseCollection("texto")).toBeNull();
  });
});

describe("isolamento do estado", () => {
  it("operações de coleções não tocam em favoritos, histórico, labs ou articles", () => {
    const base: PersonalState = {
      ...EMPTY_STATE,
      favourites: [
        { kind: "artigo", slug: "x", savedAt: "2026-12-01T00:00:00Z" },
      ],
      history: [
        { kind: "recurso", slug: "y", savedAt: "2026-12-02T00:00:00Z" },
      ],
    };

    const created = createCollection(base, "Nova");
    expect(created.favourites).toEqual(base.favourites);
    expect(created.history).toEqual(base.history);
    expect(created.labs).toEqual(base.labs);
    expect(created.articles).toEqual(base.articles);

    const withItem = addToCollection(
      created,
      created.collections[0]!.id,
      "artigo",
      "x",
    );
    expect(withItem.favourites).toEqual(base.favourites);
    expect(withItem.history).toEqual(base.history);
  });
});
