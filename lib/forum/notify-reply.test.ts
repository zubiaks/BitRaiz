import { beforeEach, describe, expect, it } from "vitest";
import {
  getForumNotifications,
  resetForumNotificationsStoreForTests,
} from "@/lib/forum";
import {
  dispatchReplyNotifications,
  extractMentionHandles,
} from "./notify-reply";

describe("lib/forum/notify-reply", () => {
  beforeEach(() => {
    resetForumNotificationsStoreForTests();
  });

  it("extrai @handles deduplicados e respeita o limite por resposta", () => {
    const handles = extractMentionHandles(
      "Olá @Ana @ana @user_1 @user-2 @user3 @user4 @user5 @user6",
    );
    expect(handles).toEqual(["ana", "user_1", "user-2", "user3", "user4"]);
  });

  it("não extrai menções quando não há @", () => {
    expect(extractMentionHandles("Olá mundo, sem menções aqui.")).toEqual([]);
  });

  it("cria reply para o autor do tópico e mention para terceiros, sem duplicar", async () => {
    const result = await dispatchReplyNotifications({
      threadSlug: "topico-teste",
      replyId: "reply-1",
      actorUserId: "user-actor",
      threadAuthorUserId: "user-author",
      body: "Concordo @author e falo com @alice e @actor",
      resolveUserIdsByHandle: async () =>
        new Map([
          ["author", "user-author"],
          ["alice", "user-alice"],
          ["actor", "user-actor"],
        ]),
    });

    expect(result).toEqual({ replyNotified: true, mentionsNotified: 1 });

    const store = await getForumNotifications();
    const authorNotifs = await store.listNotifications({
      userId: "user-author",
    });
    const aliceNotifs = await store.listNotifications({ userId: "user-alice" });
    const actorNotifs = await store.listNotifications({ userId: "user-actor" });

    expect(authorNotifs.notifications).toHaveLength(1);
    expect(authorNotifs.notifications[0]?.kind).toBe("reply");
    expect(aliceNotifs.notifications).toHaveLength(1);
    expect(aliceNotifs.notifications[0]?.kind).toBe("mention");
    expect(actorNotifs.notifications).toHaveLength(0);
  });

  it("não cria notificação de reply quando o autor é o próprio actor", async () => {
    const result = await dispatchReplyNotifications({
      threadSlug: "topico-teste",
      replyId: "reply-1",
      actorUserId: "user-actor",
      threadAuthorUserId: "user-actor",
      body: "Resposta própria",
      resolveUserIdsByHandle: async () => new Map(),
    });

    expect(result).toEqual({ replyNotified: false, mentionsNotified: 0 });

    const store = await getForumNotifications();
    const notifs = await store.listNotifications({ userId: "user-actor" });
    expect(notifs.notifications).toHaveLength(0);
  });

  it("ignora handles que não resolvem para utilizador existente", async () => {
    const result = await dispatchReplyNotifications({
      threadSlug: "topico-teste",
      replyId: "reply-1",
      actorUserId: "user-actor",
      threadAuthorUserId: "user-author",
      body: "Oi @fantasma @desconhecido",
      resolveUserIdsByHandle: async () => new Map(),
    });

    expect(result).toEqual({ replyNotified: true, mentionsNotified: 0 });

    const store = await getForumNotifications();
    const fantasmaNotifs = await store.listNotifications({
      userId: "fantasma",
    });
    expect(fantasmaNotifs.notifications).toHaveLength(0);
  });

  it("não notifica reply quando o actor desativou notificações de resposta", async () => {
    const store = await getForumNotifications();
    await store.upsertNotificationPreferences("user-actor", {
      notifyReplies: false,
    });

    const result = await dispatchReplyNotifications({
      threadSlug: "topico-teste",
      replyId: "reply-1",
      actorUserId: "user-actor",
      threadAuthorUserId: "user-author",
      body: "Resposta sem notificação",
      resolveUserIdsByHandle: async () => new Map(),
    });

    expect(result).toEqual({ replyNotified: false, mentionsNotified: 0 });

    const notifs = await store.listNotifications({ userId: "user-author" });
    expect(notifs.notifications).toHaveLength(0);
  });

  it("não notifica mention quando o actor desativou menções", async () => {
    const store = await getForumNotifications();
    await store.upsertNotificationPreferences("user-actor", {
      notifyMentions: false,
    });

    const result = await dispatchReplyNotifications({
      threadSlug: "topico-teste",
      replyId: "reply-1",
      actorUserId: "user-actor",
      threadAuthorUserId: "user-author",
      body: "Oi @alice",
      resolveUserIdsByHandle: async () => new Map([["alice", "user-alice"]]),
    });

    expect(result).toEqual({ replyNotified: true, mentionsNotified: 0 });

    const notifs = await store.listNotifications({ userId: "user-alice" });
    expect(notifs.notifications).toHaveLength(0);
  });

  it("não notifica autor do tópico quando o actor silenciou o tópico", async () => {
    const store = await getForumNotifications();
    await store.muteThread("user-actor", "topico-mutado");

    const result = await dispatchReplyNotifications({
      threadSlug: "topico-mutado",
      replyId: "reply-1",
      actorUserId: "user-actor",
      threadAuthorUserId: "user-author",
      body: "Resposta em tópico silenciado",
      resolveUserIdsByHandle: async () => new Map(),
    });

    expect(result).toEqual({ replyNotified: false, mentionsNotified: 0 });

    const notifs = await store.listNotifications({ userId: "user-author" });
    expect(notifs.notifications).toHaveLength(0);
  });

  it("não notifica mention para destinatário que silenciou o tópico", async () => {
    const store = await getForumNotifications();
    await store.muteThread("user-alice", "topico-mutado");

    const result = await dispatchReplyNotifications({
      threadSlug: "topico-mutado",
      replyId: "reply-1",
      actorUserId: "user-actor",
      threadAuthorUserId: "user-author",
      body: "Oi @alice",
      resolveUserIdsByHandle: async () => new Map([["alice", "user-alice"]]),
    });

    expect(result).toEqual({ replyNotified: true, mentionsNotified: 0 });

    const notifs = await store.listNotifications({ userId: "user-alice" });
    expect(notifs.notifications).toHaveLength(0);
  });
});
