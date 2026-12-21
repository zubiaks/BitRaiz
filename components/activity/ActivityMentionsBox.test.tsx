// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActivityMentionsBox } from "./ActivityMentionsBox";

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

const defaultMentions = {
  items: [
    {
      id: "act_1",
      targetUserId: "u1",
      sourceType: "mention" as const,
      sourceId: "post-1",
      area: "forum",
      threadSlug: "topico-um",
      threadTitle: "Tópico um",
      replyId: null,
      anchor: null,
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks, viste isto?",
      editedAt: null,
      createdAt: "2026-12-21T17:05:00.000Z",
      readAt: null,
    },
    {
      id: "act_2",
      targetUserId: "u1",
      sourceType: "reply_mention" as const,
      sourceId: "reply-1",
      area: "forum",
      threadSlug: "topico-dois",
      threadTitle: "Tópico dois",
      replyId: "reply-1",
      anchor: "#reply-reply-1",
      actor: {
        id: "u3",
        handle: "tiago",
        displayName: "Tiago",
        avatarUrl: null,
      },
      excerpt: "Concordo com o @zubiaks.",
      editedAt: null,
      createdAt: "2026-12-21T17:10:00.000Z",
      readAt: null,
    },
  ],
  nextCursor: null,
  unreadCount: 2,
  suppressed: { mutedThreads: 0, hiddenReplies: 0 },
};

describe("components/activity/ActivityMentionsBox", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  afterEach(() => {
    cleanup();
    vi.stubGlobal("fetch", originalFetch);
    vi.clearAllMocks();
  });

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("renderiza região com aria-label e itens de menção", async () => {
    fetchMock.mockResolvedValue(jsonResponse(defaultMentions));

    render(<ActivityMentionsBox />);

    const region = await waitFor(() =>
      screen.getByRole("region", { name: /Atividade e menções/ }),
    );
    expect(region).toBeTruthy();

    await waitFor(() => screen.getByText("Tópico um"));
    await waitFor(() => screen.getByText("Tópico dois"));
    expect(screen.getByText(/Olá @zubiaks, viste isto\?/)).toBeTruthy();
    expect(screen.getByText(/Concordo com o @zubiaks\./)).toBeTruthy();
  });

  it("mostra 'Sem menções novas' quando não há itens", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        ...defaultMentions,
        items: [],
        unreadCount: 0,
        suppressed: { mutedThreads: 0, hiddenReplies: 0 },
      }),
    );

    render(<ActivityMentionsBox />);

    await waitFor(() => screen.getByText(/Sem menções novas/));
  });

  it("mostra estado suprimido quando há mutes", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        ...defaultMentions,
        items: [],
        unreadCount: 0,
        suppressed: { mutedThreads: 2, hiddenReplies: 1 },
      }),
    );

    render(<ActivityMentionsBox />);

    await waitFor(() => screen.getByText(/menções em tópicos silenciados/));
    expect(screen.getByText(/Gerir mutes e notificações/)).toBeTruthy();
  });

  it("clique em 'Lida' envia PATCH com credentials same-origin e no-store", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(defaultMentions)) // GET inicial
      .mockResolvedValueOnce(jsonResponse({ updated: 1, unreadCount: 1 })); // PATCH

    render(<ActivityMentionsBox />);

    await waitFor(() => screen.getByText("Tópico um"));

    // Clica no primeiro "Lida" (item act_1)
    const buttons = screen.getAllByRole("button", { name: /^Lida$/ });
    fireEvent.click(buttons[0]);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/activity\/mentions\/read/),
        expect.objectContaining({
          method: "PATCH",
          credentials: "same-origin",
          headers: expect.objectContaining({
            "Cache-Control": "no-store",
          }),
        }),
      ),
    );

    const patchCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes("/activity/mentions/read"),
    );
    expect(patchCall).toBeDefined();
    expect(patchCall?.[1]?.body).toBe(JSON.stringify({ ids: ["act_1"] }));
  });

  it("401 no PATCH desfaz a marcação otimista", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(defaultMentions)) // GET inicial
      .mockResolvedValueOnce(jsonResponse({ error: "unauthorized" }, 401)); // PATCH falha

    render(<ActivityMentionsBox />);

    await waitFor(() => screen.getByText("Tópico um"));

    const buttons = screen.getAllByRole("button", { name: /^Lida$/ });
    fireEvent.click(buttons[0]);

    await waitFor(() =>
      expect(
        screen.getByText(/Não foi possível marcar como lida/),
      ).toBeTruthy(),
    );

    // O item continua não lido (reversão otimista)
    expect(screen.getByText(/Olá @zubiaks, viste isto\?/)).toBeTruthy();
  });

  it("filtra por área quando passado como prop", async () => {
    fetchMock.mockResolvedValue(jsonResponse(defaultMentions));

    render(<ActivityMentionsBox area="wiki" />);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("area=wiki"),
        expect.anything(),
      ),
    );
  });

  it("mostra contagem de não lidas", async () => {
    fetchMock.mockResolvedValue(jsonResponse(defaultMentions));

    render(<ActivityMentionsBox />);

    await waitFor(() => screen.getByText(/2 nova/));
  });

  it("marcar tudo como lida envia PATCH com markAllRead", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(defaultMentions)) // GET inicial
      .mockResolvedValueOnce(jsonResponse({ updated: 2, unreadCount: 0 })); // PATCH

    render(<ActivityMentionsBox />);

    await waitFor(() => screen.getByText(/2 nova/));

    const button = screen.getByRole("button", {
      name: /Marcar tudo como lida/,
    });
    fireEvent.click(button);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/activity\/mentions\/read/),
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ markAllRead: true }),
        }),
      ),
    );
  });

  it("fecha com Escape (onClose chamado)", async () => {
    const onClose = vi.fn();
    fetchMock.mockResolvedValue(jsonResponse(defaultMentions));

    render(<ActivityMentionsBox onClose={onClose} />);

    await waitFor(() => screen.getByText("Tópico um"));

    fireEvent.keyDown(document.documentElement, { key: "Escape" });

    expect(onClose).toHaveBeenCalled();
  });
});
