import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { POST as markRead } from "./ler/route";
import { currentUser } from "@/lib/auth";
import {
  getForumNotifications,
  resetForumNotificationsStoreForTests,
} from "@/lib/forum";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
}));

describe("/api/forum/notificacoes", () => {
  beforeEach(() => {
    resetForumNotificationsStoreForTests();
    vi.mocked(currentUser).mockReset();
  });

  it("rejeita pedido sem sessão com 401 e no-store", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);
    const req = new NextRequest("http://localhost/api/forum/notificacoes");
    const res = await GET(req);
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("lista notificações e marca uma ou todas como lidas", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u-1" } as never);
    const store = await getForumNotifications();
    const n1 = await store.createNotification({
      userId: "u-1",
      actorUserId: "u-2",
      threadSlug: "t-1",
      replyId: "r-1",
      kind: "reply",
    });
    if (!n1.ok) throw new Error("createNotification failed");
    await store.createNotification({
      userId: "u-1",
      actorUserId: "u-3",
      threadSlug: "t-1",
      replyId: "r-2",
      kind: "mention",
    });

    const listRes = await GET(
      new NextRequest(
        "http://localhost/api/forum/notificacoes?unreadOnly=true",
      ),
    );
    expect(listRes.status).toBe(200);
    expect(listRes.headers.get("cache-control")).toBe("no-store");
    const listBody = await listRes.json();
    expect(listBody.unreadCount).toBe(2);
    expect(listBody.notifications).toHaveLength(2);

    const readOneRes = await markRead(
      new NextRequest("http://localhost/api/forum/notificacoes/ler", {
        method: "POST",
        body: JSON.stringify({ id: n1.notification.id }),
      }),
    );
    expect(readOneRes.status).toBe(200);

    const afterOneRes = await GET(
      new NextRequest(
        "http://localhost/api/forum/notificacoes?unreadOnly=true",
      ),
    );
    const afterOneBody = await afterOneRes.json();
    expect(afterOneBody.unreadCount).toBe(1);

    const readAllRes = await markRead(
      new NextRequest("http://localhost/api/forum/notificacoes/ler", {
        method: "POST",
        body: JSON.stringify({ all: true }),
      }),
    );
    expect(readAllRes.status).toBe(200);

    const afterRes = await GET(
      new NextRequest(
        "http://localhost/api/forum/notificacoes?unreadOnly=true",
      ),
    );
    const afterBody = await afterRes.json();
    expect(afterBody.unreadCount).toBe(0);
  });

  it("marcar notificação inexistente devolve 404", async () => {
    vi.mocked(currentUser).mockResolvedValue({ id: "u-1" } as never);
    const res = await markRead(
      new NextRequest("http://localhost/api/forum/notificacoes/ler", {
        method: "POST",
        body: JSON.stringify({ id: "nao-existe" }),
      }),
    );
    expect(res.status).toBe(404);
  });
});
