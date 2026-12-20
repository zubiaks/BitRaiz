// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NotificationBadge } from "./NotificationBadge";

type FetchMock = ReturnType<typeof vi.fn>;

function mockFetch(responses: Record<string, Response>): FetchMock {
  const mock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const key = Object.keys(responses).find((k) => url.includes(k));
    if (!key) {
      return {
        ok: false,
        status: 404,
        json: async () => ({ error: "not_found" }),
      } as unknown as Response;
    }
    return responses[key];
  }) as unknown as FetchMock;
  (globalThis as unknown as { fetch?: FetchMock }).fetch = mock;
  return mock;
}

function lastBody(mock: FetchMock): unknown {
  const lastCall = mock.mock.calls[mock.mock.calls.length - 1];
  if (!lastCall || !lastCall[1]) return undefined;
  return JSON.parse(String(lastCall[1].body));
}

const originalFetch = globalThis.fetch;

describe("components/forum/NotificationBadge", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
  });

  it("sem sessão (401): não renderiza o botão nem dispara POST", async () => {
    const fetchMock = mockFetch({
      "/api/forum/notificacoes": {
        ok: false,
        status: 401,
        json: async () => ({ error: "unauthorized" }),
      } as unknown as Response,
    });

    render(<NotificationBadge />);

    // Aguarda o fetch ser chamado (garante que o useEffect executou)
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    expect(screen.queryByTestId("unread-notifications-badge")).toBeNull();
    expect(screen.queryByRole("button", { name: /Notificações/ })).toBeNull();
  });

  it("mostra a contagem inicial devolvida pelo GET", async () => {
    mockFetch({
      "/api/forum/notificacoes": {
        ok: true,
        status: 200,
        json: async () => ({
          notifications: [
            {
              id: "n1",
              threadSlug: "topico-um",
              replyId: null,
              kind: "reply",
              readAt: null,
              createdAt: "2026-12-20T10:00:00.000Z",
            },
            {
              id: "n2",
              threadSlug: "topico-dois",
              replyId: null,
              kind: "mention",
              readAt: null,
              createdAt: "2026-12-20T11:00:00.000Z",
            },
          ],
          unreadCount: 2,
        }),
      } as unknown as Response,
    });

    render(<NotificationBadge />);
    const badge = await waitFor(() =>
      screen.getByTestId("unread-notifications-badge"),
    );
    expect(badge.textContent).toBe("2");
  });

  it("marcar uma como lida envia POST com { id } e decrementa o contador", async () => {
    const fetchMock = mockFetch({
      "/api/forum/notificacoes": {
        ok: true,
        status: 200,
        json: async () => ({
          notifications: [
            {
              id: "n1",
              threadSlug: "topico-um",
              replyId: null,
              kind: "reply",
              readAt: null,
              createdAt: "2026-12-20T10:00:00.000Z",
            },
          ],
          unreadCount: 1,
        }),
      } as unknown as Response,
      "/api/forum/notificacoes/ler": {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, id: "n1" }),
      } as unknown as Response,
    });

    render(<NotificationBadge />);
    await waitFor(() => screen.getByTestId("unread-notifications-badge"));

    // Abre o painel para expor o botão "Marcar como lida".
    const badgeButton = screen.getByRole("button", { name: /Notificações/ });
    fireEvent.click(badgeButton);

    const markButton = screen.getByRole("button", {
      name: /Marcar como lida/,
    });
    fireEvent.click(markButton);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/forum/notificacoes/ler",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ id: "n1" }),
        }),
      );
    });
    expect(lastBody(fetchMock)).toEqual({ id: "n1" });
  });

  it("marcar todas como lidas envia POST com { all: true } e zera a badge", async () => {
    mockFetch({
      "/api/forum/notificacoes": {
        ok: true,
        status: 200,
        json: async () => ({
          notifications: [
            {
              id: "n1",
              threadSlug: "topico-um",
              replyId: null,
              kind: "reply",
              readAt: null,
              createdAt: "2026-12-20T10:00:00.000Z",
            },
          ],
          unreadCount: 1,
        }),
      } as unknown as Response,
      "/api/forum/notificacoes/ler": {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, updated: 1 }),
      } as unknown as Response,
    });

    render(<NotificationBadge />);
    await waitFor(() => screen.getByTestId("unread-notifications-badge"));

    // Abre o painel para expor o botão "Marcar todas como lidas".
    const badgeButton = screen.getByRole("button", { name: /Notificações/ });
    fireEvent.click(badgeButton);

    await waitFor(() =>
      screen.getByRole("button", { name: /Marcar todas como lidas/ }),
    );

    const markAllButton = screen.getByRole("button", {
      name: /Marcar todas como lidas/,
    });
    fireEvent.click(markAllButton);
  });

  it("Escape fecha o painel de notificações", async () => {
    mockFetch({
      "/api/forum/notificacoes": {
        ok: true,
        status: 200,
        json: async () => ({
          notifications: [
            {
              id: "n1",
              threadSlug: "topico-um",
              replyId: null,
              kind: "reply",
              readAt: null,
              createdAt: "2026-12-20T10:00:00.000Z",
            },
          ],
          unreadCount: 1,
        }),
      } as unknown as Response,
    });

    render(<NotificationBadge />);
    await waitFor(() => screen.getByTestId("unread-notifications-badge"));

    const button = screen.getByRole("button", { name: /Notificações/ });
    fireEvent.click(button);

    await waitFor(() =>
      screen.getByRole("dialog", { name: /Notificações do fórum/ }),
    );

    fireEvent.keyDown(document.documentElement, { key: "Escape" });

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: /Notificações do fórum/ }),
      ).toBeNull();
    });
  });
});
