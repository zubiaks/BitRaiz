import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { getActivityMentions } from "@/lib/activity";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
}));

vi.mock("@/lib/activity", () => ({
  getActivityMentions: vi.fn(),
}));

describe("/api/activity/mentions/[id]/dismiss", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "zubiaks",
    } as never);
  });

  it("rejeita sem sessão com 401", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await POST(
      new NextRequest("http://localhost/api/activity/mentions/act_1/dismiss", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "act_1" }) },
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("dispensa menção com 200", async () => {
    const mockStore = {
      dismissMention: vi.fn().mockResolvedValue({ ok: true }),
      unreadCount: vi.fn().mockResolvedValue(0),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);

    const res = await POST(
      new NextRequest("http://localhost/api/activity/mentions/act_1/dismiss", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "act_1" }) },
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(mockStore.dismissMention).toHaveBeenCalledWith("act_1", "user-1");
  });

  it("devolve 404 quando a menção não existe", async () => {
    const mockStore = {
      dismissMention: vi.fn().mockResolvedValue({
        ok: false,
        error: "Menção não encontrada.",
      }),
    };
    vi.mocked(getActivityMentions).mockResolvedValue(mockStore as never);

    const res = await POST(
      new NextRequest("http://localhost/api/activity/mentions/act_1/dismiss", {
        method: "POST",
      }),
      { params: Promise.resolve({ id: "act_1" }) },
    );
    expect(res.status).toBe(404);
  });
});
