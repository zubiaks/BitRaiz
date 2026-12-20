// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThreadMuteToggle } from "./ThreadMuteToggle";

type FetchMock = ReturnType<typeof vi.fn>;

function mockFetch(handler: (input: RequestInfo | URL) => Response): FetchMock {
  const mock = vi.fn(async (input: RequestInfo | URL) => {
    return handler(input);
  }) as unknown as FetchMock;
  (globalThis as unknown as { fetch?: FetchMock }).fetch = mock;
  return mock;
}

type FetchCall = [input: RequestInfo | URL, init?: RequestInit];

function lastCall(mock: FetchMock): FetchCall | undefined {
  return (mock.mock.calls[mock.mock.calls.length - 1] ?? undefined) as
    FetchCall | undefined;
}

const originalFetch = globalThis.fetch;

describe("components/forum/ThreadMuteToggle", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  it("401 no GET: não renderiza botão nem dispara PATCH", async () => {
    const fetchMock = mockFetch((input) => {
      const url = String(input);
      if (url.includes("/api/forum/notificacoes/preferencias")) {
        return {
          ok: false,
          status: 401,
          json: async () => ({ error: "unauthorized" }),
        } as unknown as Response;
      }
      return {
        ok: false,
        status: 404,
        json: async () => ({ error: "not_found" }),
      } as unknown as Response;
    });

    render(<ThreadMuteToggle threadSlug="topico-um" />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const [firstInput] = lastCall(fetchMock)!;
    expect(String(firstInput)).toContain("threadSlug=topico-um");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("authenticated=false: não faz fetch de sonda nem renderiza botão", async () => {
    const fetchMock = mockFetch(() => {
      return {
        ok: false,
        status: 404,
        json: async () => ({ error: "not_found" }),
      } as unknown as Response;
    });

    render(<ThreadMuteToggle threadSlug="topico-um" authenticated={false} />);

    // Dá tempo para qualquer efeito disparar.
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("estado inicial silenciado mostra 'Reativar notificações' com aria-pressed=true", async () => {
    const fetchMock = mockFetch((input) => {
      const url = String(input);
      if (url.includes("/api/forum/notificacoes/preferencias")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            isThreadMuted: true,
            mutedThreads: ["topico-um"],
          }),
        } as unknown as Response;
      }
      return {
        ok: false,
        status: 404,
        json: async () => ({ error: "not_found" }),
      } as unknown as Response;
    });

    render(<ThreadMuteToggle threadSlug="topico-um" />);

    const button = await waitFor(() =>
      screen.getByRole("button", { name: /Reativar notificações/ }),
    );
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("clique envia PATCH com { threadSlug, muted } e credentials same-origin", async () => {
    const fetchMock = mockFetch((input: RequestInfo | URL) => {
      const url = String(input);
      if (!url.includes("/api/forum/notificacoes/preferencias")) {
        return {
          ok: false,
          status: 404,
          json: async () => ({ error: "not_found" }),
        } as unknown as Response;
      }

      const init = lastCall(fetchMock)?.[1];
      if (init?.method === "PATCH") {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            isThreadMuted: true,
            mutedThreads: ["topico-um"],
          }),
        } as unknown as Response;
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          isThreadMuted: false,
          mutedThreads: [],
        }),
      } as unknown as Response;
    });

    render(<ThreadMuteToggle threadSlug="topico-um" />);

    await waitFor(() =>
      screen.getByRole("button", { name: /Silenciar tópico/ }),
    );

    const button = await waitFor(() =>
      screen.getByRole("button", { name: /Silenciar tópico/ }),
    );

    await act(async () => {
      fireEvent.click(button);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/forum/notificacoes/preferencias",
        expect.objectContaining({
          method: "PATCH",
          credentials: "same-origin",
          body: JSON.stringify({ threadSlug: "topico-um", muted: true }),
        }),
      );
    });
  });

  it("falha 500 mantém estado anterior e exibe mensagem em role=status", async () => {
    const fetchMock = mockFetch((input) => {
      const url = String(input);
      if (!url.includes("/api/forum/notificacoes/preferencias")) {
        return {
          ok: false,
          status: 404,
          json: async () => ({ error: "not_found" }),
        } as unknown as Response;
      }

      const init = lastCall(fetchMock)?.[1];
      if (init?.method === "PATCH") {
        return {
          ok: false,
          status: 500,
          json: async () => ({ error: "server_error" }),
        } as unknown as Response;
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          isThreadMuted: false,
          mutedThreads: [],
        }),
      } as unknown as Response;
    });

    render(<ThreadMuteToggle threadSlug="topico-um" />);

    const button = await waitFor(() =>
      screen.getByRole("button", { name: /Silenciar tópico/ }),
    );
    expect(button.getAttribute("aria-pressed")).toBe("false");

    await act(async () => {
      fireEvent.click(button);
      // Permite que a promise interna do handler (fetch + setState) resolva
      // e o React commite o estado de erro antes de continuar.
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    // Estado mantido: ainda mostra "Silenciar tópico"
    expect(
      screen
        .getByRole("button", { name: /Silenciar tópico/ })
        .getAttribute("aria-pressed"),
    ).toBe("false");

    const status = screen.getByRole("status");
    expect(status.textContent).toContain("Não foi possível atualizar");
  });
});
