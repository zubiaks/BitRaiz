import { describe, expect, it } from "vitest";
import {
  clearArticleRead,
  countArticlesRead,
  markArticleRead,
} from "@/lib/personal/store";
import { EMPTY_STATE, isArticleRead } from "@/lib/personal/types";

describe("leitura de artigos", () => {
  it("começa sem artigos lidos", () => {
    expect(EMPTY_STATE.articles).toEqual([]);
    expect(countArticlesRead(EMPTY_STATE).total).toBe(0);
  });

  it("marcar ao chegar ao fim guarda a data em readAt", () => {
    const state = markArticleRead(EMPTY_STATE, "linux/comandos", "auto");
    const entry = state.articles.find((item) => item.slug === "linux/comandos");

    expect(entry?.readAt).not.toBeNull();
    expect(entry?.markedAt).toBeNull();
    expect(isArticleRead(entry)).toBe(true);
    expect(countArticlesRead(state).total).toBe(1);
    expect(countArticlesRead(state).manual).toBe(0);
  });

  it("marcar à mão guarda a data em markedAt e conta como lido", () => {
    const state = markArticleRead(EMPTY_STATE, "git/branches", "manual");
    const entry = state.articles.find((item) => item.slug === "git/branches");

    expect(entry?.readAt).toBeNull();
    expect(entry?.markedAt).not.toBeNull();
    expect(isArticleRead(entry)).toBe(true);
    expect(countArticlesRead(state).manual).toBe(1);
  });

  it("é idempotente: a segunda marca não muda a data da primeira", () => {
    const first = markArticleRead(EMPTY_STATE, "redes/arp", "auto");
    const second = markArticleRead(first, "redes/arp", "auto");

    expect(second.articles[0]?.readAt).toBe(first.articles[0]?.readAt);
    expect(second.articles).toHaveLength(1);
  });

  it("marcar à mão um artigo já lido no fim não apaga a leitura automática", () => {
    const auto = markArticleRead(EMPTY_STATE, "redes/arp", "auto");
    const both = markArticleRead(auto, "redes/arp", "manual");
    const entry = both.articles[0];

    expect(entry?.readAt).toBe(auto.articles[0]?.readAt);
    expect(entry?.markedAt).not.toBeNull();
  });

  it("desmarcar devolve o artigo ao início, com as duas marcas limpas", () => {
    const read = markArticleRead(EMPTY_STATE, "redes/arp", "manual");
    const cleared = clearArticleRead(read, "redes/arp");

    expect(cleared.articles).toEqual([]);
    expect(countArticlesRead(cleared).total).toBe(0);
  });

  it("desmarcar um artigo que não existe não muda nada", () => {
    const read = markArticleRead(EMPTY_STATE, "redes/arp", "auto");
    const cleared = clearArticleRead(read, "git/outro");

    expect(cleared.articles).toHaveLength(1);
  });

  it("não mexe no resto do estado", () => {
    const withFavourite = {
      ...EMPTY_STATE,
      favourites: [
        { kind: "artigo" as const, slug: "linux/x", savedAt: "2026-12-01" },
      ],
    };
    const state = markArticleRead(withFavourite, "linux/x", "auto");

    expect(state.favourites).toEqual(withFavourite.favourites);
    expect(state.history).toEqual(withFavourite.history);
  });
});
