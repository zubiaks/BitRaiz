import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { getActivityMentions } from "@/lib/activity";
import { getForumNotifications } from "@/lib/forum";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
}));

vi.mock("@/lib/activity", () => ({
  getActivityMentions: vi.fn(),
}));

vi.mock("@/lib/forum", () => ({
  getForumNotifications: vi.fn(),
}));

const defaultMentions = {
  items: [
    {
      id: "act_9f8a12",
      targetUserId: "user-1",
      sourceType: "mention" as const,
      sourceId: "post-1",
      area: "forum",
      threadSlug: "arquitetura-bbcode-v0-28",
      threadTitle: "Notas sobre edição por autor",
      replyId: null,
      anchor: null,
      actor: {
        id: "usr_12",
        handle: "tiago",
        displayName: "Tiago",
        avatarUrl: null,
      },
      excerpt: "Revi o contrato do PATCH e @zubiaks confirmou o fluxo.",
      editedAt: null,
      createdAt: "2026-12-21T17:05:00.000Z",
      readAt: null,
    },
  ],
  nextCursor: null,
  unreadCount: 1,
  suppressed: { mutedThreads: 0, hiddenReplies: 0 },
};

describe("/api/activity/mentions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "zubiaks",
    } as never);
  });

  it("rejeita sem sessão com 401", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await GET(
      new NextRequest("http://localhost/api/activity/mentions"),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("devolve menções filtradas pelo servidor", async () => {
    const mockStore = {
      listActivityMentions: vi.fn().mockResolvedValue(defaultMentions),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);
    const mockForumStore = {
      listMutedThreads: vi.fn().mockResolvedValue([]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockForumStore as never);

    const res = await GET(
      new NextRequest(
        "http://localhost/api/activity/mentions?area=forum&unreadOnly=true&limit=10",
      ),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(body.items).toHaveLength(1);
    expect(body.unreadCount).toBe(1);
    expect(mockStore.listActivityMentions).toHaveBeenCalledWith({
      userId: "user-1",
      unreadOnly: true,
      area: "forum",
      limit: 10,
      cursor: undefined,
      mutedThreadSlugs: [],
      hiddenReplyIds: [],
    });
  });

  it("passa tópicos silenciados para o store (filtro servidor)", async () => {
    const mockStore = {
      listActivityMentions: vi.fn().mockResolvedValue(defaultMentions),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);
    const mockForumStore = {
      listMutedThreads: vi
        .fn()
        .mockResolvedValue([
          {
            userId: "user-1",
            threadSlug: "topico-silenciado",
            createdAt: "2026-12-21T00:00:00.000Z",
          },
        ]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockForumStore as never);

    await GET(new NextRequest("http://localhost/api/activity/mentions"));

    expect(mockStore.listActivityMentions).toHaveBeenCalledWith(
      expect.objectContaining({
        mutedThreadSlugs: ["topico-silenciado"],
      }),
    );
  });

  it("rejeita área inválida (ignora o parâmetro)", async () => {
    const mockStore = {
      listActivityMentions: vi.fn().mockResolvedValue(defaultMentions),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);
    const mockForumStore = {
      listMutedThreads: vi.fn().mockResolvedValue([]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockForumStore as never);

    const res = await GET(
      new NextRequest(
        "http://localhost/api/activity/mentions?area=AreaInvalida",
      ),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mockStore.listActivityMentions).toHaveBeenCalledWith(
      expect.objectContaining({ area: undefined }),
    );
    expect(body.items).toHaveLength(1);
  });

  it("usa limit padrão 20 quando não especificado", async () => {
    const mockStore = {
      listActivityMentions: vi.fn().mockResolvedValue(defaultMentions),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);
    const mockForumStore = {
      listMutedThreads: vi.fn().mockResolvedValue([]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockForumStore as never);

    await GET(new NextRequest("http://localhost/api/activity/mentions"));

    expect(mockStore.listActivityMentions).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 20 }),
    );
  });

  it("limita limit a 50 máximo", async () => {
    const mockStore = {
      listActivityMentions: vi.fn().mockResolvedValue(defaultMentions),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);
    const mockForumStore = {
      listMutedThreads: vi.fn().mockResolvedValue([]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockForumStore as never);

    await GET(
      new NextRequest("http://localhost/api/activity/mentions?limit=999"),
    );

    expect(mockStore.listActivityMentions).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 20 }),
    );
  });
});
