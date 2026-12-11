import { describe, expect, it } from "vitest";
import { importState, setLabStep, toggleCompleted } from "@/lib/personal/store";
import { EMPTY_STATE } from "@/lib/personal/types";

/**
 * Importação de estado pessoal.
 *
 * O par do export. Sem isto, exportar é uma cópia de segurança que nunca se
 * restaura — e quem limpou o browser perde tudo.
 */

const VALID = JSON.stringify({
  version: 1,
  favourites: [
    {
      kind: "recurso",
      slug: "redes/wireshark",
      savedAt: "2026-12-01T10:00:00.000Z",
    },
  ],
  history: [
    { kind: "artigo", slug: "redes/dns", savedAt: "2026-12-02T10:00:00.000Z" },
  ],
  labs: [{ slug: "linux/permissoes", steps: [0, 1], completedAt: null }],
  preferences: { theme: "light", level: "Intermédio", platforms: ["Linux"] },
});

describe("importState", () => {
  it("aceita um estado exportado por esta aplicação", () => {
    const state = importState(VALID);
    expect(state).not.toBeNull();
    expect(state!.favourites).toHaveLength(1);
    expect(state!.favourites[0].slug).toBe("redes/wireshark");
    expect(state!.history[0].kind).toBe("artigo");
    expect(state!.preferences.theme).toBe("light");
  });

  it("devolve null para texto que não é JSON", () => {
    expect(importState("isto não é json")).toBeNull();
    expect(importState("")).toBeNull();
  });

  it("devolve null para JSON que não é um objeto", () => {
    expect(importState("[]")).toBeNull();
    expect(importState("42")).toBeNull();
    expect(importState("null")).toBeNull();
  });

  it("devolve null quando não há nada para recuperar", () => {
    expect(importState('{"version":1}')).toBeNull();
    expect(importState('{"favourites":[]}')).toBeNull();
  });

  it("descarta itens inválidos mas mantém os bons", () => {
    const state = importState(
      JSON.stringify({
        favourites: [
          { kind: "recurso", slug: "ok" },
          { kind: "inventado", slug: "mau" },
        ],
      }),
    );
    expect(state!.favourites).toHaveLength(1);
    expect(state!.favourites[0].slug).toBe("ok");
  });

  it("nunca lança — um ficheiro errado é um erro a corrigir, não uma página quebrada", () => {
    const cases = ["{", "}", "[[[[", '{"favourites":"não é lista"}', "\u0000"];
    for (const input of cases) {
      expect(() => importState(input)).not.toThrow();
    }
  });
});

describe("setLabStep", () => {
  it("marca a conclusão apenas depois dos três passos", () => {
    let state = setLabStep(EMPTY_STATE, "linux/comandos", 0, true);
    state = setLabStep(state, "linux/comandos", 1, true);

    expect(state.labs[0].completedAt).toBeNull();

    state = setLabStep(state, "linux/comandos", 2, true);

    expect(state.labs[0].steps).toEqual([0, 1, 2]);
    expect(state.labs[0].completedAt).not.toBeNull();
  });

  it("remove a conclusão ao desmarcar um passo", () => {
    let state = setLabStep(EMPTY_STATE, "linux/comandos", 0, true);
    state = setLabStep(state, "linux/comandos", 1, true);
    state = setLabStep(state, "linux/comandos", 2, true);
    state = setLabStep(state, "linux/comandos", 1, false);

    expect(state.labs[0].completedAt).toBeNull();
  });
});

describe("toggleCompleted", () => {
  it("marca e desmarca conteúdo concluído sem alterar o resto", () => {
    const marked = toggleCompleted(EMPTY_STATE, "artigo", "linux/permissoes");
    expect(marked.completed).toHaveLength(1);

    const restored = toggleCompleted(marked, "artigo", "linux/permissoes");
    expect(restored.completed).toHaveLength(0);
  });
});
