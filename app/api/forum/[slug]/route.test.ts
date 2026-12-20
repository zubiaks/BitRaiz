import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";
import { currentUser, getAuthStore } from "@/lib/auth";
import { dispatchReplyNotifications } from "@/lib/forum/notify-reply";
import { createForumThread, resetForumStoreForTests } from "@/lib/forum";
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
        "http://localhost/api/forum/arp-gratuito-e-conflitos-vlan",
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
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-actor",
      handle: "actor",
    } as never);

    const res = await POST(
      new NextRequest(
        "http://localhost/api/forum/arp-gratuito-e-conflitos-vlan",
        {
          method: "POST",
          body: JSON.stringify({
            author: "Actor",
            body: "Concordo @alice e @bob",
          }),
        },
      ),
      context("arp-gratuito-e-conflitos-vlan"),
    );

    expect(res.status).toBe(201);

    expect(dispatchReplyNotifications).toHaveBeenCalledTimes(1);
    const call = vi.mocked(dispatchReplyNotifications).mock.calls[0][0];
    expect(call.threadSlug).toBe("arp-gratuito-e-conflitos-vlan");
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
      category: "redes",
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
        "http://localhost/api/forum/arp-gratuito-e-conflitos-vlan",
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
      "http://localhost/api/forum/arp-gratuito-e-conflitos-vlan",
      { method: "POST", body: "não é json" },
    );

    const res = await POST(req, context("arp-gratuito-e-conflitos-vlan"));
    expect(res.status).toBe(400);
    expect(dispatchReplyNotifications).not.toHaveBeenCalled();
  });
});
