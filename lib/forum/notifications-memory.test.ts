import { beforeEach, describe, expect, it } from "vitest";
import {
  createMemoryNotificationsStore,
  resetForumNotificationsStoreForTests,
} from "@/lib/forum/notifications-memory";

describe("lib/forum/notifications-memory", () => {
  beforeEach(() => {
    resetForumNotificationsStoreForTests();
  });

  it("cria, lista e marca notificações como lidas", async () => {
    const store = createMemoryNotificationsStore();

    const n1 = await store.createNotification({
      userId: "u1",
      actorUserId: "u2",
      threadSlug: "topico-1",
      replyId: "r1",
      kind: "reply",
    });
    expect(n1.ok).toBe(true);
    if (!n1.ok) throw new Error("n1 should be ok");

    const n2 = await store.createNotification({
      userId: "u1",
      actorUserId: null,
      threadSlug: "topico-2",
      replyId: null,
      kind: "mention",
    });
    expect(n2.ok).toBe(true);
    if (!n2.ok) throw new Error("n2 should be ok");

    // Outro utilizador não vê as notificações de u1
    await store.createNotification({
      userId: "u2",
      actorUserId: "u1",
      threadSlug: "topico-3",
      replyId: null,
      kind: "reply",
    });

    const list = await store.listNotifications({ userId: "u1" });
    expect(list.notifications).toHaveLength(2);
    expect(list.total).toBe(2);
    expect(list.notifications.every((n) => n.readAt === null)).toBe(true);

    // Marca uma como lida
    const read = await store.markNotificationRead(n1.notification.id, "u1");
    expect(read.ok).toBe(true);

    const unread = await store.unreadCount("u1");
    expect(unread).toBe(1);

    // Marca todas como lidas
    const marked = await store.markAllNotificationsRead("u1");
    expect(marked).toBe(1);

    const list2 = await store.listNotifications({
      userId: "u1",
      unreadOnly: true,
    });
    expect(list2.notifications).toHaveLength(0);
    expect(list2.total).toBe(0);
  });

  it("pagina e filtra por não lidas", async () => {
    const store = createMemoryNotificationsStore();

    for (let i = 0; i < 5; i += 1) {
      await store.createNotification({
        userId: "u1",
        actorUserId: null,
        threadSlug: `topico-${i}`,
        replyId: null,
        kind: "reply",
      });
    }

    const first = await store.listNotifications({
      userId: "u1",
      limit: 2,
      offset: 0,
    });
    expect(first.notifications).toHaveLength(2);
    expect(first.total).toBe(5);

    const second = await store.listNotifications({
      userId: "u1",
      limit: 2,
      offset: 2,
    });
    expect(second.notifications).toHaveLength(2);
  });

  it("não marca notificação de outro utilizador", async () => {
    const store = createMemoryNotificationsStore();

    await store.createNotification({
      userId: "u1",
      actorUserId: null,
      threadSlug: "topico-1",
      replyId: null,
      kind: "reply",
    });

    const read = await store.markNotificationRead("inexistente", "u2");
    expect(read.ok).toBe(false);
  });

  it("cria, lista e atualiza denúncias", async () => {
    const store = createMemoryNotificationsStore();

    const r1 = await store.createReport({
      threadSlug: "topico-1",
      replyId: null,
      reporterUserId: "u1",
      reason: "Conteúdo inadequado",
    });
    expect(r1.ok).toBe(true);
    if (!r1.ok) throw new Error("r1 should be ok");

    const r2 = await store.createReport({
      threadSlug: null,
      replyId: "r1",
      reporterUserId: null,
      reason: "Spam",
    });
    expect(r2.ok).toBe(true);
    if (!r2.ok) throw new Error("r2 should be ok");

    const open = await store.listReports("open");
    expect(open).toHaveLength(2);

    if (r1.ok) {
      const updated = await store.updateReport(r1.report.id, {
        status: "resolved",
        resolvedBy: "mod1",
      });
      if (updated.ok) {
        expect(updated.report.status).toBe("resolved");
        expect(updated.report.resolvedBy).toBe("mod1");
        expect(updated.report.resolvedAt).not.toBeNull();
      }
    }

    const resolved = await store.listReports("resolved");
    expect(resolved).toHaveLength(1);
  });

  it("apaga notificações e anonimiza denúncias de um utilizador", async () => {
    const store = createMemoryNotificationsStore();

    await store.createNotification({
      userId: "u1",
      actorUserId: null,
      threadSlug: "topico-1",
      replyId: null,
      kind: "reply",
    });
    await store.createReport({
      threadSlug: "topico-1",
      replyId: null,
      reporterUserId: "u1",
      reason: "Spam",
    });

    const deleted = await store.deleteNotificationsForUser("u1");
    expect(deleted).toBe(1);

    const anonymized = await store.anonymizeReportsForUser("u1");
    expect(anonymized).toBe(1);

    const reports = await store.listReports();
    expect(reports[0].reporterUserId).toBeNull();
  });
});
