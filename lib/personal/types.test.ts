import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFERENCES,
  EMPTY_STATE,
  normaliseItem,
  normaliseState,
  type PersonalState,
} from "@/lib/personal/types";

describe("lib/personal/types", () => {
  it("o estado vazio tem tudo o que a interface espera", () => {
    expect(EMPTY_STATE.version).toBe(1);
    expect(EMPTY_STATE.favourites).toEqual([]);
    expect(EMPTY_STATE.history).toEqual([]);
    expect(EMPTY_STATE.labs).toEqual([]);
    expect(EMPTY_STATE.preferences).toEqual(DEFAULT_PREFERENCES);
  });

  it("aceita um item válido", () => {
    const item = normaliseItem({
      kind: "recurso",
      slug: "redes/wireshark",
      savedAt: "2026-12-09T10:00:00.000Z",
    });
    expect(item).not.toBeNull();
    expect(item?.kind).toBe("recurso");
    expect(item?.slug).toBe("redes/wireshark");
  });

  it("rejeita tipos desconhecidos e slugs vazios", () => {
    expect(normaliseItem({ kind: "mensagem", slug: "x" })).toBeNull();
    expect(normaliseItem({ kind: "recurso", slug: "" })).toBeNull();
    expect(normaliseItem(null)).toBeNull();
    expect(normaliseItem("texto")).toBeNull();
  });

  it("preenche savedAt quando falta", () => {
    const item = normaliseItem({ kind: "artigo", slug: "redes/dns" });
    expect(item?.savedAt).toBeTruthy();
    expect(Number.isNaN(new Date(item!.savedAt).getTime())).toBe(false);
  });

  it("normaliseState devolve estado vazio para lixo", () => {
    expect(normaliseState(null)).toEqual(EMPTY_STATE);
    expect(normaliseState("nada")).toEqual(EMPTY_STATE);
    expect(normaliseState(42)).toEqual(EMPTY_STATE);
  });

  it("descarta itens inválidos e mantém os bons", () => {
    const state = normaliseState({
      favourites: [
        { kind: "recurso", slug: "a" },
        { kind: "invalido", slug: "b" },
        { kind: "artigo", slug: "" },
      ],
    });
    expect(state.favourites).toHaveLength(1);
    expect(state.favourites[0].slug).toBe("a");
  });

  it("corrige preferências inválidas em vez de as guardar", () => {
    const state = normaliseState({
      preferences: {
        theme: "neon",
        level: "Muito difícil",
        platforms: [1, "Linux"],
      },
    });
    expect(state.preferences.theme).toBe("auto");
    expect(state.preferences.level).toBe("todos");
    expect(state.preferences.platforms).toEqual(["Linux"]);
  });

  it("mantém progresso de laboratório válido", () => {
    const state = normaliseState({
      labs: [
        { slug: "git/laboratorio-001-primeiro-repositorio", steps: [0, 1, 2] },
        { slug: "", steps: [0] },
      ],
    });
    expect(state.labs).toHaveLength(1);
    expect(state.labs[0].steps).toEqual([0, 1, 2]);
    expect(state.labs[0].completedAt).toBeNull();
  });

  it("o estado normalizado é serializável — é o que a exportação faz", () => {
    const state: PersonalState = normaliseState({
      favourites: [{ kind: "laboratorio", slug: "linux/permissoes" }],
    });
    const roundTrip = normaliseState(JSON.parse(JSON.stringify(state)));
    expect(roundTrip).toEqual(state);
  });
});
