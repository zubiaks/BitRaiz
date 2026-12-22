// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThreadMuteToggle } from "./ThreadMuteToggle";

/* ··· Captura o `fetch` original uma vez, antes de qualquer mock. Isto garante
   que, mesmo em execuções paralelas (maxWorkers > 1), cada teste restaura o
   `globalThis.fetch` para a implementação verdadeira. */
const originalFetch = globalThis.fetch;

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

describe("components/forum/ThreadMuteToggle", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  afterEach(() => {
    cleanup();
    vi.stubGlobal("fetch", originalFetch);
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("401 no GET: não renderiza botão nem dispara PATCH", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "unauthorized" }, 401));

    render(<ThreadMuteToggle threadSlug="topico-um-401" />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const [firstInput] = fetchMock.mock.calls[0];
    expect(String(firstInput)).toContain("threadSlug=topico-um-401");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("authenticated=false: não faz fetch de sonda nem renderiza botão", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "not_found" }, 404));

    render(
      <ThreadMuteToggle
        threadSlug="topico-um-autfalse"
        authenticated={false}
      />,
    );

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("estado inicial silenciado mostra 'Reativar notificações' com aria-pressed=true", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        isThreadMuted: true,
        mutedThreads: ["topico-um-mute"],
      }),
    );

    render(<ThreadMuteToggle threadSlug="topico-um-mute" />);

    const button = await waitFor(() =>
      screen.getByRole("button", { name: /Reativar notificações/ }),
    );
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("clique envia PATCH com { threadSlug, muted } e credentials same-origin", async () => {
    // GET de sonda devolve 200 com isThreadMuted=false; PATCH devolve 200 com
    // isThreadMuted=true → o botão muda para "Reativar notificações".
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ isThreadMuted: false, mutedThreads: [] }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          isThreadMuted: true,
          mutedThreads: ["topico-um-patch"],
        }),
      );

    render(<ThreadMuteToggle threadSlug="topico-um-patch" />);

    // loadState() corre via setTimeout(0) no useEffect; só clicar quando o
    // botão deixar de estar desabilitado (authenticated resolvido).
    const button = await waitFor(() => {
      const btn = screen.getByRole("button", { name: /Silenciar tópico/ });
      expect((btn as HTMLButtonElement).disabled).toBe(false);
      return btn;
    });

    fireEvent.click(button);

    await waitFor(() =>
      screen.getByRole("button", { name: /Reativar notificações/ }),
    );
    expect(
      screen
        .getByRole("button", { name: /Reativar notificações/ })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    // Contrato HTTP: PATCH com payload e credentials esperados.
    const patchCall = fetchMock.mock.calls.find(([, init]) =>
      init?.body?.includes("muted"),
    );
    expect(patchCall).toBeDefined();
    expect(patchCall?.[1]?.method).toBe("PATCH");
    expect(patchCall?.[1]?.credentials).toBe("same-origin");
    expect(patchCall?.[1]?.body).toBe(
      JSON.stringify({ threadSlug: "topico-um-patch", muted: true }),
    );
  });

  it("falha 500 mantém estado anterior e exibe mensagem em role=status", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ isThreadMuted: false, mutedThreads: [] }),
      ) // GET sonda
      .mockResolvedValueOnce(jsonResponse({ error: "server_error" }, 500)); // PATCH toggle

    render(<ThreadMuteToggle threadSlug="topico-um-500" />);

    const button = await waitFor(() =>
      screen.getByRole("button", { name: /Silenciar tópico/ }),
    );
    expect(button.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(button);

    // Garante que o PATCH foi efetivamente disparado antes de afirmar o estado final.
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    // findByRole faz polling assíncrono: espera pelo role="status" com a
    // mensagem de erro final, eliminando a corrida entre o fetch simulado e a
    // leitura síncrona do nó (flake sob carga do pre-push).
    const status = await screen.findByRole("status", undefined, {
      timeout: 5000,
    });
    expect(status.textContent).toContain("Não foi possível atualizar");
    expect(
      screen
        .getByRole("button", { name: /Silenciar tópico/ })
        .getAttribute("aria-pressed"),
    ).toBe("false");
  });
});
