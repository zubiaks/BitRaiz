import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH } from "./route";
import { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { getActivityMentions } from "@/lib/activity";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
}));

vi.mock("@/lib/activity", () => ({
  getActivityMentions: vi.fn(),
}));

function patchReq(body?: unknown) {
  return new NextRequest("http://localhost/api/activity/mentions/read", {
    method: "PATCH",
    ...(body
      ? {
          body: JSON.stringify(body),
          headers: { "Content-Type": "application/json" },
        }
      : {}),
  });
}

describe("/api/activity/mentions/read", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "zubiaks",
    } as never);
  });

  it("rejeita sem sessão com 401", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await PATCH(patchReq({ ids: ["act_1"] }));
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("rejeita payload inválido com 400", async () => {
    const mockStore = {
      unreadCount: vi.fn().mockResolvedValue(0),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);

    const res = await PATCH(patchReq({}));
    expect(res.status).toBe(400);
  });

  it("marca menções específicas como lidas", async () => {
    const mockStore = {
      markMentionRead: vi.fn().mockResolvedValue({ ok: true }),
      unreadCount: vi.fn().mockResolvedValue(0),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);

    const res = await PATCH(patchReq({ ids: ["act_1", "act_2"] }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.updated).toBe(2);
    expect(mockStore.markMentionRead).toHaveBeenCalledWith("act_1", "user-1");
    expect(mockStore.markMentionRead).toHaveBeenCalledWith("act_2", "user-1");
  });

  it("marca todas como lidas com markAllRead", async () => {
    const mockStore = {
      markAllMentionsRead: vi.fn().mockResolvedValue(3),
      unreadCount: vi.fn().mockResolvedValue(0),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);

    const res = await PATCH(patchReq({ markAllRead: true }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.updated).toBe(3);
    expect(mockStore.markAllMentionsRead).toHaveBeenCalledWith(
      "user-1",
      undefined,
    );
  });

  it("marca todas como lidas antes de uma data", async () => {
    const mockStore = {
      markAllMentionsRead: vi.fn().mockResolvedValue(2),
      unreadCount: vi.fn().mockResolvedValue(1),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);

    const res = await PATCH(
      patchReq({ markAllRead: true, before: "2026-12-21T18:00:00.000Z" }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(mockStore.markAllMentionsRead).toHaveBeenCalledWith(
      "user-1",
      "2026-12-21T18:00:00.000Z",
    );
    expect(body.unreadCount).toBe(1);
  });

  it("ignora ids não strings", async () => {
    const mockStore = {
      markMentionRead: vi.fn().mockResolvedValue({ ok: true }),
      unreadCount: vi.fn().mockResolvedValue(0),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);

    const res = await PATCH(patchReq({ ids: ["act_1", 123, null, ""] }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.updated).toBe(1);
    expect(mockStore.markMentionRead).toHaveBeenCalledTimes(1);
  });
});
