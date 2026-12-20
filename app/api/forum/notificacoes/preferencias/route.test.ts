import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH } from "./route";
import { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import {
  getForumNotifications,
  resetForumNotificationsStoreForTests,
} from "@/lib/forum";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
}));

vi.mock("@/lib/forum", () => ({
  getForumNotifications: vi.fn(),
  resetForumNotificationsStoreForTests: vi.fn(),
}));

function patchReq(body?: unknown) {
  return new NextRequest(
    "http://localhost/api/forum/notificacoes/preferencias",
    {
      method: "PATCH",
      ...(body
        ? {
            body: JSON.stringify(body),
            headers: { "Content-Type": "application/json" },
          }
        : {}),
    },
  );
}

const defaultPrefs = {
  userId: "user-1",
  notifyReplies: true,
  notifyMentions: true,
  notifyModeration: true,
  updatedAt: "2026-12-20T00:00:00.000Z",
};

describe("/api/forum/notificacoes/preferencias", () => {
  beforeEach(() => {
    resetForumNotificationsStoreForTests();
    vi.resetAllMocks();
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "ana",
    } as never);
  });

  it("rejeita sem sessão com 401", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("devolve preferências padrão quando não há registo", async () => {
    const mockStore = {
      getNotificationPreferences: vi.fn().mockResolvedValue(defaultPrefs),
      listMutedThreads: vi.fn().mockResolvedValue([]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.notifyReplies).toBe(true);
    expect(body.notifyMentions).toBe(true);
    expect(body.notifyModeration).toBe(true);
  });

  it("atualiza preferências via PATCH", async () => {
    const updatedPrefs = { ...defaultPrefs, notifyReplies: false };
    const mockStore = {
      getNotificationPreferences: vi.fn().mockResolvedValue(defaultPrefs),
      upsertNotificationPreferences: vi.fn().mockResolvedValue(updatedPrefs),
      listMutedThreads: vi.fn().mockResolvedValue([]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await PATCH(patchReq({ notifyReplies: false }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.notifyReplies).toBe(false);
    expect(mockStore.upsertNotificationPreferences).toHaveBeenCalledWith(
      "user-1",
      { notifyReplies: false },
    );
  });

  it("rejeita PATCH sem preferências com 400", async () => {
    const mockStore = {
      getNotificationPreferences: vi.fn().mockResolvedValue(defaultPrefs),
      listMutedThreads: vi.fn().mockResolvedValue([]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await PATCH(patchReq({}));
    expect(res.status).toBe(400);
  });

  it("aceita strings booleanas no PATCH", async () => {
    const updatedPrefs = { ...defaultPrefs, notifyMentions: false };
    const mockStore = {
      getNotificationPreferences: vi.fn().mockResolvedValue(defaultPrefs),
      upsertNotificationPreferences: vi.fn().mockResolvedValue(updatedPrefs),
      listMutedThreads: vi.fn().mockResolvedValue([]),
    };
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await PATCH(patchReq({ notifyMentions: "false" }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.notifyMentions).toBe(false);
  });

  function fullStore(initialMutes: string[] = []) {
    let mutes = [...initialMutes];
    return {
      getNotificationPreferences: vi.fn().mockResolvedValue(defaultPrefs),
      upsertNotificationPreferences: vi.fn().mockResolvedValue(defaultPrefs),
      isThreadMuted: vi
        .fn()
        .mockImplementation((_userId: string, slug: string) =>
          Promise.resolve(mutes.includes(slug)),
        ),
      muteThread: vi
        .fn()
        .mockImplementation(async (_userId: string, slug: string) => {
          if (!mutes.includes(slug)) mutes.push(slug);
        }),
      unmuteThread: vi
        .fn()
        .mockImplementation(async (_userId: string, slug: string) => {
          mutes = mutes.filter((s) => s !== slug);
        }),
      listMutedThreads: vi.fn().mockImplementation(async () =>
        Promise.resolve(
          mutes.map((slug) => ({
            userId: "user-1",
            threadSlug: slug,
            createdAt: "2026-12-20T00:00:00.000Z",
          })),
        ),
      ),
    };
  }

  it("silencia tópico via PATCH com threadSlug e muted=true", async () => {
    const mockStore = fullStore([]);
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await PATCH(patchReq({ threadSlug: "topico-um", muted: true }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mockStore.muteThread).toHaveBeenCalledWith("user-1", "topico-um");
    expect(mockStore.unmuteThread).not.toHaveBeenCalled();
    expect(body.isThreadMuted).toBe(true);
    expect(body.mutedThreads).toEqual(["topico-um"]);
  });

  it("reativa tópico via PATCH com threadSlug e muted=false", async () => {
    const mockStore = fullStore(["topico-um"]);
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await PATCH(
      patchReq({ threadSlug: "topico-um", muted: false }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mockStore.unmuteThread).toHaveBeenCalledWith("user-1", "topico-um");
    expect(mockStore.muteThread).not.toHaveBeenCalled();
    expect(body.isThreadMuted).toBe(false);
    expect(body.mutedThreads).toEqual([]);
  });

  it("rejeita PATCH com threadSlug inválido", async () => {
    const mockStore = fullStore([]);
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await PATCH(
      patchReq({ threadSlug: "Topico Um!", muted: true }),
    );
    expect(res.status).toBe(400);
    expect(mockStore.muteThread).not.toHaveBeenCalled();
  });

  it("GET com threadSlug devolve isThreadMuted e mutedThreads", async () => {
    const mockStore = fullStore(["topico-um"]);
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await GET(
      new NextRequest(
        "http://localhost/api/forum/notificacoes/preferencias?threadSlug=topico-um",
      ),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.isThreadMuted).toBe(true);
    expect(body.mutedThreads).toEqual(["topico-um"]);
    expect(mockStore.isThreadMuted).not.toHaveBeenCalled();
    expect(mockStore.listMutedThreads).toHaveBeenCalledWith("user-1");
  });

  it("GET sem threadSlug devolve mutedThreads (lista completa) sem isThreadMuted", async () => {
    const mockStore = fullStore(["topico-um"]);
    vi.mocked(getForumNotifications).mockResolvedValue(mockStore as never);

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.isThreadMuted).toBeUndefined();
    expect(body.mutedThreads).toEqual(["topico-um"]);
    expect(mockStore.isThreadMuted).not.toHaveBeenCalled();
    expect(mockStore.listMutedThreads).toHaveBeenCalledWith("user-1");
  });
});
