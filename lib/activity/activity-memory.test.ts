import { beforeEach, describe, expect, it } from "vitest";
import {
  createActivityMentionsStore,
  resetActivityMentionsStoreForTests,
} from "@/lib/activity/activity-memory";

describe("lib/activity/activity-memory", () => {
  beforeEach(() => {
    resetActivityMentionsStoreForTests();
  });

  it("cria e lista menções para o utilizador alvo", async () => {
    const store = createActivityMentionsStore();

    const n1 = await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "post-1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico um",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks, viste isto?",
    });
    expect(n1.ok).toBe(true);
    if (!n1.ok) throw new Error("n1 should be ok");

    const n2 = await store.createMention({
      targetUserId: "u1",
      sourceType: "reply_mention",
      sourceId: "reply-1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico um",
      replyId: "reply-1",
      anchor: "#reply-reply-1",
      actor: {
        id: "u3",
        handle: "tiago",
        displayName: "Tiago",
        avatarUrl: null,
      },
      excerpt: "Concordo com o @zubiaks.",
    });
    expect(n2.ok).toBe(true);

    // Outro utilizador não vê as menções de u1
    await store.createMention({
      targetUserId: "u2",
      sourceType: "mention",
      sourceId: "post-2",
      area: "forum",
      threadSlug: "topico-2",
      threadTitle: "Tópico dois",
      actor: {
        id: "u1",
        handle: "zubiaks",
        displayName: "Zubiaks",
        avatarUrl: null,
      },
      excerpt: "Oi @ana.",
    });

    const list = await store.listActivityMentions({
      userId: "u1",
    });
    expect(list.items).toHaveLength(2);
    expect(list.unreadCount).toBe(2);
    expect(list.items.every((m) => m.readAt === null)).toBe(true);
  });

  it("filtra por área", async () => {
    const store = createActivityMentionsStore();

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Fórum",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p2",
      area: "wiki",
      threadSlug: "wiki-1",
      threadTitle: "Wiki",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Vê a wiki @zubiaks.",
    });

    const forum = await store.listActivityMentions({
      userId: "u1",
      area: "forum",
    });
    expect(forum.items).toHaveLength(1);
    expect(forum.items[0].threadTitle).toBe("Fórum");

    const wiki = await store.listActivityMentions({
      userId: "u1",
      area: "wiki",
    });
    expect(wiki.items).toHaveLength(1);
    expect(wiki.items[0].threadTitle).toBe("Wiki");
  });

  it("filtra por não lidas (unreadOnly)", async () => {
    const store = createActivityMentionsStore();

    const n1 = await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico um",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });
    if (!n1.ok) throw new Error("n1 should be ok");

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p2",
      area: "forum",
      threadSlug: "topico-2",
      threadTitle: "Tópico dois",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Oi @zubiaks.",
    });

    await store.markMentionRead(n1.mention.id, "u1");

    const unread = await store.listActivityMentions({
      userId: "u1",
      unreadOnly: true,
    });
    expect(unread.items).toHaveLength(1);
    expect(unread.unreadCount).toBe(1);
    expect(unread.items[0].threadTitle).toBe("Tópico dois");
  });

  it("exclui menções de tópicos silenciados (mutedThreadSlugs)", async () => {
    const store = createActivityMentionsStore();

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-ativo",
      threadTitle: "Ativo",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p2",
      area: "forum",
      threadSlug: "topico-silenciado",
      threadTitle: "Silenciado",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Oi @zubiaks.",
    });

    const list = await store.listActivityMentions({
      userId: "u1",
      mutedThreadSlugs: ["topico-silenciado"],
    });
    expect(list.items).toHaveLength(1);
    expect(list.items[0].threadSlug).toBe("topico-ativo");
    expect(list.suppressed.mutedThreads).toBe(1);
  });

  it("exclui menções a respostas ocultas (hiddenReplyIds)", async () => {
    const store = createActivityMentionsStore();

    await store.createMention({
      targetUserId: "u1",
      sourceType: "reply_mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico",
      replyId: "reply-ativo",
      anchor: "#reply-reply-ativo",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });

    await store.createMention({
      targetUserId: "u1",
      sourceType: "reply_mention",
      sourceId: "p2",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico",
      replyId: "reply-oculto",
      anchor: "#reply-reply-oculto",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Oi @zubiaks.",
    });

    const list = await store.listActivityMentions({
      userId: "u1",
      hiddenReplyIds: ["reply-oculto"],
    });
    expect(list.items).toHaveLength(1);
    expect(list.items[0].replyId).toBe("reply-ativo");
    expect(list.suppressed.hiddenReplies).toBe(1);
  });

  it("upsert idempotente por (target_user_id, source_type, source_id)", async () => {
    const store = createActivityMentionsStore();

    const n1 = await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "post-1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Título original",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Primeira versão @zubiaks.",
    });
    if (!n1.ok) throw new Error("n1 should be ok");
    const id1 = n1.mention.id;

    const n2 = await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "post-1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Título atualizado",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Versão editada @zubiaks.",
    });
    if (!n2.ok) throw new Error("n2 should be ok");

    expect(n2.mention.id).toBe(id1);
    expect(n2.mention.threadTitle).toBe("Título atualizado");
    expect(n2.mention.excerpt).toBe("Versão editada @zubiaks.");

    const list = await store.listActivityMentions({ userId: "u1" });
    expect(list.items).toHaveLength(1);
  });

  it("marca menção como lida", async () => {
    const store = createActivityMentionsStore();

    const n1 = await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });
    if (!n1.ok) throw new Error("n1 should be ok");

    const read = await store.markMentionRead(n1.mention.id, "u1");
    expect(read.ok).toBe(true);

    const unread = await store.unreadCount("u1");
    expect(unread).toBe(0);

    const list = await store.listActivityMentions({ userId: "u1" });
    expect(list.items[0].readAt).not.toBeNull();
  });

  it("não marca menção de outro utilizador", async () => {
    const store = createActivityMentionsStore();

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });

    const read = await store.markMentionRead("inexistente", "u2");
    expect(read.ok).toBe(false);
    expect(read).toMatchObject({ ok: false, error: "Menção não encontrada." });
  });

  it("marca todas como lidas", async () => {
    const store = createActivityMentionsStore();

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico um",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });
    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p2",
      area: "forum",
      threadSlug: "topico-2",
      threadTitle: "Tópico dois",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Oi @zubiaks.",
    });

    const marked = await store.markAllMentionsRead("u1");
    expect(marked).toBe(2);

    const unread = await store.unreadCount("u1");
    expect(unread).toBe(0);
  });

  it("dispensa menção individual", async () => {
    const store = createActivityMentionsStore();

    const n1 = await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });
    if (!n1.ok) throw new Error("n1 should be ok");

    const dismissed = await store.dismissMention(n1.mention.id, "u1");
    expect(dismissed.ok).toBe(true);

    const list = await store.listActivityMentions({ userId: "u1" });
    expect(list.items).toHaveLength(0);
  });

  it("não dispensa menção de outro utilizador", async () => {
    const store = createActivityMentionsStore();

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });

    const dismissed = await store.dismissMention("inexistente", "u2");
    expect(dismissed.ok).toBe(false);
    expect(dismissed).toMatchObject({
      ok: false,
      error: "Menção não encontrada.",
    });
  });

  it("apaga todas as menções de um utilizador", async () => {
    const store = createActivityMentionsStore();

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Tópico",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Olá @zubiaks.",
    });
    await store.createMention({
      targetUserId: "u2",
      sourceType: "mention",
      sourceId: "p2",
      area: "forum",
      threadSlug: "topico-2",
      threadTitle: "Tópico",
      actor: {
        id: "u1",
        handle: "zubiaks",
        displayName: "Zubiaks",
        avatarUrl: null,
      },
      excerpt: "Oi @ana.",
    });

    const deleted = await store.deleteMentionsForUser("u1");
    expect(deleted).toBe(1);

    const list = await store.listActivityMentions({ userId: "u1" });
    expect(list.items).toHaveLength(0);
  });

  it("ordena por createdAt desc", async () => {
    const store = createActivityMentionsStore();

    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p1",
      area: "forum",
      threadSlug: "topico-1",
      threadTitle: "Mais antigo",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Antigo @zubiaks.",
    });
    await new Promise((r) => setTimeout(r, 5));
    await store.createMention({
      targetUserId: "u1",
      sourceType: "mention",
      sourceId: "p2",
      area: "forum",
      threadSlug: "topico-2",
      threadTitle: "Mais recente",
      actor: {
        id: "u2",
        handle: "ana",
        displayName: "Ana",
        avatarUrl: null,
      },
      excerpt: "Recente @zubiaks.",
    });

    const list = await store.listActivityMentions({ userId: "u1" });
    expect(list.items[0].threadTitle).toBe("Mais recente");
    expect(list.items[1].threadTitle).toBe("Mais antigo");
  });

  it("pagina com cursor", async () => {
    const store = createActivityMentionsStore();

    for (let i = 0; i < 5; i += 1) {
      await store.createMention({
        targetUserId: "u1",
        sourceType: "mention",
        sourceId: `p${i}`,
        area: "forum",
        threadSlug: `topico-${i}`,
        threadTitle: `Tópico ${i}`,
        actor: {
          id: "u2",
          handle: "ana",
          displayName: "Ana",
          avatarUrl: null,
        },
        excerpt: `Item ${i} @zubiaks.`,
      });
    }

    const first = await store.listActivityMentions({
      userId: "u1",
      limit: 2,
    });
    expect(first.items).toHaveLength(2);
    expect(first.nextCursor).not.toBeNull();

    const second = await store.listActivityMentions({
      userId: "u1",
      limit: 2,
      cursor: first.nextCursor!,
    });
    expect(second.items).toHaveLength(2);
    expect(second.items[0].threadTitle).not.toBe(first.items[0].threadTitle);

    const third = await store.listActivityMentions({
      userId: "u1",
      limit: 2,
      cursor: second.nextCursor!,
    });
    expect(third.items).toHaveLength(1);
    expect(third.nextCursor).toBeNull();
  });
});
