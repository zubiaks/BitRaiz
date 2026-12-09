import { afterEach, describe, expect, it, vi } from "vitest";
import { pushFavourite, removeFavourite } from "@/lib/personal/favourites-api";

/**
 * O contrato com `/api/favoritos`, do lado do browser.
 *
 * A regra que estes testes protegem: **falhar a conta nunca lança**. Guardar
 * no browser não pode depender da rede, da sessão ou do servidor estar de pé.
 */

const fetchMock = vi.fn();

function response(status: number, body: unknown = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("lib/personal/favourites-api", () => {
  it("guardar manda o par (kind, slug) para a rota", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(response(200, { added: 1, total: 1 }));

    expect(await pushFavourite("artigo", "o-que-e-o-git")).toBe(true);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/favoritos");
    expect(init.method).toBe("POST");

    const body = JSON.parse(init.body as string);
    expect(body.items[0]).toMatchObject({
      kind: "artigo",
      slug: "o-que-e-o-git",
    });
    expect(typeof body.items[0].savedAt).toBe("string");
  });

  it("sem sessão a rota responde 401 e isso não é um erro a mostrar", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(response(401));

    expect(await pushFavourite("artigo", "git")).toBe(false);
  });

  it("a rede em baixo devolve false em vez de lançar", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockRejectedValue(new Error("offline"));

    expect(await pushFavourite("artigo", "git")).toBe(false);
    expect(await removeFavourite("artigo", "git")).toBe(false);
  });

  it("remover passa tipo e slug no URL, codificados", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(response(200, { ok: true }));

    expect(await removeFavourite("laboratorio", "git/primeiro")).toBe(true);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/favoritos?kind=laboratorio&slug=git%2Fprimeiro");
    expect(init.method).toBe("DELETE");
  });

  it("um erro do servidor devolve false, não uma exceção", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(response(500));

    expect(await pushFavourite("projeto", "bitraiz")).toBe(false);
  });
});
