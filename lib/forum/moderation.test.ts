import { beforeEach, describe, expect, it } from "vitest";
import {
  addForumReply,
  createForumThread,
  hideForumReply,
  restoreForumReply,
  resetForumNotificationsStoreForTests,
  resetForumStoreForTests,
  toggleForumThreadLocked,
} from "@/lib/forum";

describe("lib/forum/moderation", () => {
  beforeEach(() => {
    resetForumStoreForTests();
    resetForumNotificationsStoreForTests();
  });

  it("bloqueia e desbloqueia um tópico", async () => {
    const created = await createForumThread({
      title: "Tópico para bloquear",
      body: "Conteúdo do tópico para teste de bloqueio.",
      category: "duvidas",
    });
    if (!created.ok) throw new Error("createForumThread failed");
    const slug = created.thread.slug;

    const locked = await toggleForumThreadLocked(slug);
    expect(locked?.locked).toBe(true);

    const unlocked = await toggleForumThreadLocked(slug);
    expect(unlocked?.locked).toBe(false);
  });

  it("oculta e restaura uma resposta", async () => {
    const created = await createForumThread({
      title: "Tópico para moderação de resposta",
      body: "Conteúdo do tópico para teste de ocultação de resposta.",
      category: "duvidas",
    });
    if (!created.ok) throw new Error("createForumThread failed");
    const slug = created.thread.slug;

    const added = await addForumReply(slug, {
      author: "Mod",
      body: "Resposta a ocultar",
    });
    if (!added.ok) throw new Error("addForumReply failed");
    const replyId = added.thread.replies[0].id;

    const hidden = await hideForumReply(slug, replyId);
    const hiddenReply = hidden?.replies.find((r) => r.id === replyId);
    expect(hiddenReply?.hidden).toBe(true);

    const restored = await restoreForumReply(slug, replyId);
    const restoredReply = restored?.replies.find((r) => r.id === replyId);
    expect(restoredReply?.hidden).toBe(false);
  });

  it("retorna null quando o tópico não existe", async () => {
    const locked = await toggleForumThreadLocked("nao-existe");
    expect(locked).toBeNull();

    const hidden = await hideForumReply("nao-existe", "reply-x");
    expect(hidden).toBeNull();
  });

  it("retorna null quando a resposta não existe no tópico", async () => {
    const created = await createForumThread({
      title: "Tópico sem respostas",
      body: "Conteúdo do tópico sem respostas para teste.",
      category: "duvidas",
    });
    if (!created.ok) throw new Error("createForumThread failed");

    const hidden = await hideForumReply(
      created.thread.slug,
      "reply-inexistente",
    );
    expect(hidden).toBeNull();
  });
});
