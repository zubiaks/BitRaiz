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
import NotificationPreferences from "./NotificationPreferences";

type FetchMock = ReturnType<typeof vi.fn>;

const originalFetch = globalThis.fetch;

function mockFetch(handler: (input: RequestInfo | URL) => Response): FetchMock {
  const mock = vi.fn(async (input: RequestInfo | URL) => {
    return handler(input);
  }) as unknown as FetchMock;
  (globalThis as unknown as { fetch?: FetchMock }).fetch = mock;
  return mock;
}

describe("components/forum/NotificationPreferences", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  it("401 no GET: não renderiza UI de preferências", async () => {
    const fetchMock = mockFetch(() => {
      return {
        ok: false,
        status: 401,
        json: async () => ({ error: "unauthorized" }),
      } as unknown as Response;
    });

    render(<NotificationPreferences />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    expect(
      screen.queryByRole("heading", { name: /Notificações do fórum/ }),
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("carrega preferências e mostra toggles nos estados corretos", async () => {
    mockFetch(() => {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          notifyReplies: false,
          notifyMentions: true,
          notifyModeration: false,
          mutedThreads: ["topico-um"],
        }),
      } as unknown as Response;
    });

    render(<NotificationPreferences />);

    await waitFor(() => {
      const el = screen.getByLabelText(
        /Notificar sobre respostas aos meus tópicos/,
      );
      expect((el as HTMLInputElement).checked).toBe(false);
    });

    const mentionsToggle = screen.getByLabelText(
      /Notificar quando me mencionam/,
    );
    expect((mentionsToggle as HTMLInputElement).checked).toBe(true);

    const mutedItem = screen.getByText("topico-um");
    expect(mutedItem).not.toBeNull();

    const mutedLink = screen.getByRole("link", { name: "topico-um" });
    expect(mutedLink).not.toBeNull();
    expect((mutedLink as HTMLAnchorElement).href).toContain("/forum/topico-um");

    const reativarButton = screen.getByRole("button", {
      name: /Reativar notificações/,
    });
    expect(reativarButton).not.toBeNull();
  });

  it("sem tópicos silenciados: mostra mensagem de estado vazio", async () => {
    mockFetch(() => {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          notifyReplies: true,
          notifyMentions: true,
          notifyModeration: true,
          mutedThreads: [],
        }),
      } as unknown as Response;
    });

    render(<NotificationPreferences />);

    await waitFor(() => {
      expect(
        screen.getByText(/Não tens nenhum tópico silenciado/),
      ).not.toBeNull();
    });
  });

  it("clique em toggle envia PATCH com a preferência", async () => {
    const fetchMock = mockFetch(() => {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          notifyReplies: false,
          notifyMentions: true,
          notifyModeration: false,
          mutedThreads: ["topico-um"],
        }),
      } as unknown as Response;
    });

    render(<NotificationPreferences />);

    await waitFor(() => {
      const el = screen.getByLabelText(
        /Notificar sobre respostas aos meus tópicos/,
      );
      expect((el as HTMLInputElement).checked).toBe(false);
    });

    const repliesToggle = screen.getByLabelText(
      /Notificar sobre respostas aos meus tópicos/,
    );

    await act(async () => {
      fireEvent.click(repliesToggle);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/forum/notificacoes/preferencias",
        expect.objectContaining({
          method: "PATCH",
          credentials: "same-origin",
          body: JSON.stringify({ notifyReplies: true }),
        }),
      );
    });
  });

  it("clique em reativar tópico silenciado envia PATCH com muted=false", async () => {
    const fetchMock = mockFetch(() => {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          notifyReplies: false,
          notifyMentions: true,
          notifyModeration: false,
          mutedThreads: ["topico-um"],
        }),
      } as unknown as Response;
    });

    render(<NotificationPreferences />);

    const reativarButton = await waitFor(() =>
      screen.getByRole("button", { name: /Reativar notificações/ }),
    );

    await act(async () => {
      fireEvent.click(reativarButton);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/forum/notificacoes/preferencias",
        expect.objectContaining({
          method: "PATCH",
          credentials: "same-origin",
          body: JSON.stringify({ threadSlug: "topico-um", muted: false }),
        }),
      );
    });
  });
});
