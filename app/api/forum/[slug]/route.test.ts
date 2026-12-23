import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { DELETE, PATCH, POST } from "./route";
import {
  PATCH as patchReplyRoute,
  DELETE as deleteReplyRoute,
} from "./[replyId]/route";
import { currentUser, getAuthStore } from "@/lib/auth";
import { dispatchReplyNotifications } from "@/lib/forum/notify-reply";
import {
  addForumReply,
  createForumThread,
  resetForumStoreForTests,
} from "@/lib/forum";
import { userCan } from "@/lib/forum/access";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
  getAuthStore: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/forum/access", () => ({
  userCan: vi.fn(() => true),
}));

vi.mock("@/lib/forum/notify-reply", () => ({
  dispatchReplyNotifications: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/forum/access", () => ({
  userCan: vi.fn(() => true),
}));

vi.mock("@/lib/forum/notify-reply", () => ({
  dispatchReplyNotifications: vi.fn(),
}));

function context(slug: string) {
  return { params: Promise.resolve({ slug }) };
}

function contextWithReply(slug: string, replyId: string) {
  return { params: Promise.resolve({ slug, replyId }) };
}

describe("/api/forum/[slug]", () => {
  beforeEach(() => {
    resetForumStoreForTests();
    vi.resetAllMocks();
    vi.mocked(userCan).mockReturnValue(true);
    vi.mocked(dispatchReplyNotifications).mockResolvedValue({
      replyNotified: false,
      mentionsNotified: 0,
    });

    // Mock de getAuthStore com findUserByHandle que resolve "alice" -> "user-alice"
    vi.mocked(getAuthStore).mockResolvedValue({
      findUserByHandle: vi.fn(async (handle: string) => {
        if (handle === "alice") {
          return { id: "user-alice", handle: "alice" } as never;
        }
        if (handle === "bob") {
          return { id: "user-bob", handle: "bob" } as never;
        }
        return null;
      }),
    } as never);
  });

  it("rejeita pedido sem sessão com 401", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await POST(
      new NextRequest(
        "http://localhost/api/forum/resolver-conflito-merge-git",
        {
          method: "POST",
          body: JSON.stringify({ author: "X", body: "Olá mundo" }),
        },
      ),
      context("arp-gratuito-e-conflitos-vlan"),
    );

    expect(res.status).toBe(401);
    expect(dispatchReplyNotifications).not.toHaveBeenCalled();
  });

  it("chama dispatchReplyNotifications com dados da resposta persistida", async () => {
    const criado = await createForumThread({
      title: "Resolver conflito merge git",
      body: "Teste de resposta com resolução de conflitos de merge.",
      category: "ajuda",
    });
    if (!criado.ok) throw new Error("Falha ao criar tópico de teste");
    const slug = criado.thread.slug;

    vi.mocked(currentUser).mockResolvedValue({
      id: "user-actor",
      handle: "actor",
    } as never);

    const res = await POST(
      new NextRequest(`http://localhost/api/forum/${slug}`, {
        method: "POST",
        body: JSON.stringify({
          author: "Actor",
          body: "Concordo @alice e @bob",
        }),
      }),
      context(slug),
    );

    expect(res.status).toBe(201);

    expect(dispatchReplyNotifications).toHaveBeenCalledTimes(1);
    const call = vi.mocked(dispatchReplyNotifications).mock.calls[0][0];
    expect(call.threadSlug).toBe(slug);
    expect(call.replyId).toEqual(expect.any(String));
    expect(call.actorUserId).toBe("user-actor");
    expect(call.threadAuthorUserId).toBe("");
    expect(call.body).toBe("Concordo @alice e @bob");
    expect(typeof call.resolveUserIdsByHandle).toBe("function");

    // Verifica que resolveUserIdsByHandle usa getAuthStore + findUserByHandle
    const resolved = await call.resolveUserIdsByHandle(["alice", "bob"]);
    expect(getAuthStore).toHaveBeenCalled();
    expect(resolved.get("alice")).toBe("user-alice");
    expect(resolved.get("bob")).toBe("user-bob");
  });

  it("passa threadAuthorUserId real quando o tópico tem authorId", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-actor",
      handle: "actor",
    } as never);

    // Cria um tópico com authorId definido
    const criado = await createForumThread({
      title: "Tópico com autor identificado",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Autor do Tópico",
      authorId: "user-thread-author",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const res = await POST(
      new NextRequest(`http://localhost/api/forum/${slug}`, {
        method: "POST",
        body: JSON.stringify({
          author: "Actor",
          body: "Ótima pergunta!",
        }),
      }),
      context(slug),
    );

    expect(res.status).toBe(201);

    expect(dispatchReplyNotifications).toHaveBeenCalledTimes(1);
    const call = vi.mocked(dispatchReplyNotifications).mock.calls[0][0];
    expect(call.threadAuthorUserId).toBe("user-thread-author");
  });

  it("não chama dispatchReplyNotifications quando o tópico não existe", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-actor",
      handle: "actor",
    } as never);

    const res = await POST(
      new NextRequest("http://localhost/api/forum/topico-inexistente", {
        method: "POST",
        body: JSON.stringify({ author: "X", body: "Olá" }),
      }),
      context("topico-inexistente"),
    );

    expect(res.status).toBe(404);
    expect(dispatchReplyNotifications).not.toHaveBeenCalled();
  });

  it("rejeita corpo inválido com 400 sem chamar notificações", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-actor",
      handle: "actor",
    } as never);

    const res = await POST(
      new NextRequest(
        "http://localhost/api/forum/resolver-conflito-merge-git",
        {
          method: "POST",
          body: JSON.stringify({ author: "X" }),
        },
      ),
      context("arp-gratuito-e-conflitos-vlan"),
    );

    expect(res.status).toBe(400);
    expect(dispatchReplyNotifications).not.toHaveBeenCalled();
  });

  it("rejeita JSON inválido com 400", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-actor",
      handle: "actor",
    } as never);

    const req = new NextRequest(
      "http://localhost/api/forum/resolver-conflito-merge-git",
      { method: "POST", body: "não é json" },
    );

    const res = await POST(req, context("arp-gratuito-e-conflitos-vlan"));
    expect(res.status).toBe(400);
    expect(dispatchReplyNotifications).not.toHaveBeenCalled();
  });

  // ── PATCH edição de tópico ──────────────────────────────────────────────

  it("PATCH edita título e corpo do tópico pelo autor", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-author",
      handle: "author",
    } as never);

    const criado = await createForumThread({
      title: "Título original",
      body: "Corpo original com mais de dez caracteres.",
      category: "ajuda",
      author: "Autor",
      authorId: "user-author",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const res = await PATCH(
      new NextRequest(`http://localhost/api/forum/${slug}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: "Título editado",
          body: "Corpo editado com mais de dez caracteres aqui.",
        }),
      }),
      context(slug),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.thread.title).toBe("Título editado");
    expect(json.thread.body).toBe(
      "Corpo editado com mais de dez caracteres aqui.",
    );
    expect(json.thread.editedAt).not.toBeNull();
  });

  it("PATCH devolve 401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await PATCH(
      new NextRequest(
        "http://localhost/api/forum/resolver-conflito-merge-git",
        {
          method: "PATCH",
          body: JSON.stringify({ title: "Novo título" }),
        },
      ),
      context("arp-gratuito-e-conflitos-vlan"),
    );

    expect(res.status).toBe(401);
  });

  it("PATCH devolve 403 para terceiro que não é autor", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-terceiro",
      handle: "terceiro",
    } as never);
    vi.mocked(userCan).mockReturnValue(false);

    const criado = await createForumThread({
      title: "Tópico do autor",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Autor",
      authorId: "user-autor",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const res = await PATCH(
      new NextRequest(`http://localhost/api/forum/${slug}`, {
        method: "PATCH",
        body: JSON.stringify({ title: "Tentativa de edição" }),
      }),
      context(slug),
    );

    expect(res.status).toBe(403);
  });

  it("PATCH devolve 403 em tópico trancado (não-mod)", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-autor",
      handle: "autor",
    } as never);
    vi.mocked(userCan).mockReturnValue(false);

    const criado = await createForumThread({
      title: "Tópico trancado",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Autor",
      authorId: "user-autor",
      locked: true,
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const res = await PATCH(
      new NextRequest(`http://localhost/api/forum/${slug}`, {
        method: "PATCH",
        body: JSON.stringify({ title: "Tentativa" }),
      }),
      context(slug),
    );

    expect(res.status).toBe(403);
  });

  // ── DELETE tópico ───────────────────────────────────────────────────────

  it("DELETE remove o tópico pelo autor (soft-delete)", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-autor",
      handle: "autor",
    } as never);

    const criado = await createForumThread({
      title: "Tópico para remover",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Autor",
      authorId: "user-autor",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const res = await DELETE(
      new NextRequest(`http://localhost/api/forum/${slug}`, {
        method: "DELETE",
      }),
      context(slug),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });

  it("DELETE devolve 401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await DELETE(
      new NextRequest(
        "http://localhost/api/forum/resolver-conflito-merge-git",
        {
          method: "DELETE",
        },
      ),
      context("arp-gratuito-e-conflitos-vlan"),
    );

    expect(res.status).toBe(401);
  });

  it("DELETE devolve 403 para terceiro que não é autor", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-terceiro",
      handle: "terceiro",
    } as never);
    vi.mocked(userCan).mockReturnValue(false);

    const criado = await createForumThread({
      title: "Tópico do autor",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Autor",
      authorId: "user-autor",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const res = await DELETE(
      new NextRequest(`http://localhost/api/forum/${slug}`, {
        method: "DELETE",
      }),
      context(slug),
    );

    expect(res.status).toBe(403);
  });
});

// ── PATCH/DELETE resposta ───────────────────────────────────────────────

describe("/api/forum/[slug]/[replyId]", () => {
  beforeEach(() => {
    resetForumStoreForTests();
    vi.resetAllMocks();
    vi.mocked(userCan).mockReturnValue(true);
  });

  it("PATCH edita resposta pelo autor", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-autor",
      handle: "autor",
    } as never);

    const criado = await createForumThread({
      title: "Tópico",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Autor",
      authorId: "user-autor",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const replied = await storeAddReply(
      slug,
      "user-autor",
      "Resposta original com mais de dez caracteres.",
    );
    expect(replied.ok).toBe(true);
    if (!replied.ok) return;
    const replyId = replied.thread.replies[0].id;

    const res = await patchReplyRoute(
      new NextRequest(`http://localhost/api/forum/${slug}/${replyId}`, {
        method: "PATCH",
        body: JSON.stringify({
          body: "Resposta editada com mais de dez caracteres aqui.",
        }),
      }),
      contextWithReply(slug, replyId),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    const edited = json.thread.replies.find(
      (r: { id: string }) => r.id === replyId,
    );
    expect(edited.body).toBe(
      "Resposta editada com mais de dez caracteres aqui.",
    );
    expect(edited.editedAt).not.toBeNull();
  });

  it("PATCH resposta devolve 403 para terceiro", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-terceiro",
      handle: "terceiro",
    } as never);
    vi.mocked(userCan).mockReturnValue(false);

    const criado = await createForumThread({
      title: "Tópico",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Autor",
      authorId: "user-autor",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const replied = await storeAddReply(
      slug,
      "user-autor",
      "Resposta original com mais de dez caracteres.",
    );
    expect(replied.ok).toBe(true);
    if (!replied.ok) return;
    const replyId = replied.thread.replies[0].id;

    const res = await patchReplyRoute(
      new NextRequest(`http://localhost/api/forum/${slug}/${replyId}`, {
        method: "PATCH",
        body: JSON.stringify({ body: "Tentativa" }),
      }),
      contextWithReply(slug, replyId),
    );

    expect(res.status).toBe(403);
  });

  it("DELETE remove resposta pelo autor (soft-delete)", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-autor",
      handle: "autor",
    } as never);

    const criado = await createForumThread({
      title: "Tópico",
      body: "Corpo válido com mais de dez caracteres aqui.",
      category: "ajuda",
      author: "Autor",
      authorId: "user-autor",
    });
    expect(criado.ok).toBe(true);
    if (!criado.ok) return;
    const slug = criado.thread.slug;

    const replied = await storeAddReply(
      slug,
      "user-autor",
      "Resposta original com mais de dez caracteres.",
    );
    expect(replied.ok).toBe(true);
    if (!replied.ok) return;
    const replyId = replied.thread.replies[0].id;

    const res = await deleteReplyRoute(
      new NextRequest(`http://localhost/api/forum/${slug}/${replyId}`, {
        method: "DELETE",
      }),
      contextWithReply(slug, replyId),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });
});

// Helper para adicionar resposta direta na store (bypassa a rota POST)
async function storeAddReply(slug: string, authorId: string, body: string) {
  return addForumReply(slug, { author: "Autor", authorId, body });
}
