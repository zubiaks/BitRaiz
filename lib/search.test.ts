import { describe, expect, it } from "vitest";

import { matchesTerms, normalise, tokeniseQuery } from "@/lib/search";

describe("normalise", () => {
  it("passa a minúsculas e tira os acentos", () => {
    expect(normalise("Permissões")).toBe("permissoes");
    expect(normalise("Análise de REDE")).toBe("analise de rede");
  });

  it("não altera texto que já está normalizado", () => {
    expect(normalise("git merge")).toBe("git merge");
  });
});

describe("tokeniseQuery", () => {
  it("divide em termos normalizados sem espaços extra", () => {
    expect(tokeniseQuery("  Linux   Permissões  ")).toEqual([
      "linux",
      "permissoes",
    ]);
  });

  it("devolve lista vazia para texto vazio ou só espaços", () => {
    expect(tokeniseQuery("   ")).toEqual([]);
  });
});

describe("matchesTerms", () => {
  it("aceita qualquer ordem", () => {
    expect(matchesTerms(["linux", "permissoes"], "Permissões no Linux")).toBe(
      true,
    );
  });

  it("normaliza termos passados com maiúsculas ou acentos", () => {
    expect(matchesTerms(["Linux", "Permissões"], "permissoes linux")).toBe(
      true,
    );
  });

  it("exige todos os termos", () => {
    expect(matchesTerms(["linux", "dns"], "Permissões no Linux")).toBe(false);
  });

  it("sem termos, tudo corresponde", () => {
    expect(matchesTerms([], "qualquer coisa")).toBe(true);
  });

  it("procura em vários campos ao mesmo tempo", () => {
    expect(
      matchesTerms(["rede"], "DNS", "Como funciona a rede e a resolução"),
    ).toBe(true);
  });
});
