import { describe, expect, it } from "vitest";
import { applySearchFilter } from "./queries";

type T = Parameters<typeof applySearchFilter>[0][number];

function thread(
  over: Partial<T> & { id: string; title: string; body: string },
): T {
  return {
    slug: over.id,
    author: "Membro",
    authorId: null,
    category: "ajuda",
    resolved: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    replies: [],
    ...over,
  } as T;
}

describe("applySearchFilter", () => {
  it("ranks a title hit above a body-only hit", () => {
    const threads = [
      thread({
        id: "body-only",
        title: "Nota",
        body: "fala sobre VLAN na passagem",
      }),
      thread({ id: "title-hit", title: "VLAN trunking", body: "configuração" }),
    ];
    const out = applySearchFilter(threads, "vlan", {});
    expect(out.map((t) => t.id)).toEqual(["title-hit", "body-only"]);
  });

  it("matches terms inside replies", () => {
    const threads = [
      thread({
        id: "reply-hit",
        title: "Dúvida com OSPF",
        body: "configuração",
        replies: [
          {
            id: "r1",
            author: "Ana",
            body: "use area 0 no ponto",
            createdAt: "2026-01-02T00:00:00.000Z",
          },
        ],
      }),
    ];
    expect(applySearchFilter(threads, "ospf").map((t) => t.id)).toEqual([
      "reply-hit",
    ]);
  });

  it("filters by category, prefix and resolved state", () => {
    const threads = [
      thread({
        id: "a",
        title: "VLAN A",
        body: "x",
        category: "laboratorios",
        prefixId: "duvida",
        resolved: true,
      }),
      thread({
        id: "b",
        title: "VLAN B",
        body: "y",
        category: "ajuda",
        prefixId: "bug",
        resolved: false,
      }),
    ];
    expect(
      applySearchFilter(threads, "vlan", { category: "laboratorios" }).map(
        (t) => t.id,
      ),
    ).toEqual(["a"]);
    expect(
      applySearchFilter(threads, "vlan", { prefix: "bug" }).map((t) => t.id),
    ).toEqual(["b"]);
    expect(
      applySearchFilter(threads, "vlan", { resolvedOnly: true }).map(
        (t) => t.id,
      ),
    ).toEqual(["a"]);
  });

  it("returns nothing for an empty query", () => {
    expect(
      applySearchFilter(
        [thread({ id: "a", title: "x", body: "y" })],
        "   ",
        {},
      ),
    ).toEqual([]);
  });
});
