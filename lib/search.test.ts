import { describe, expect, it } from "vitest";

import { matchesTerms, normalise } from "@/lib/search";

describe("normalise", () => {
  it("passa a minúsculas e tira os acentos", () => {
    expect(normalise("Permissões")).toBe("permissoes");
    expect(normalise("Análise de REDE")).toBe("analise de rede");
  });

  it("não altera texto que já está normalizado", () => {
    expect(normalise("git merge")).toBe("git merge");
  });
});

describe("matchesTerms", () => {
  it("aceita qualquer ordem", () => {
    expect(matchesTerms(["linux", "permissoes"], "Permissões no Linux")).toBe(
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
