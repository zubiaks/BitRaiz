import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, PATCH, POST } from "./route";
import { currentUser } from "@/lib/auth";
import { userCan } from "@/lib/forum/access";
import { recordAudit } from "@/lib/admin/audit";
import {
  createForumThread,
  addForumReply,
  resetForumStoreForTests,
  resetForumNotificationsStoreForTests,
} from "@/lib/forum";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
}));
vi.mock("@/lib/forum/access", () => ({
  userCan: vi.fn(),
}));
vi.mock("@/lib/admin/audit", () => ({
  recordAudit: vi.fn(),
}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

const modUser = {
  id: "mod-1",
  handle: "mod",
  displayName: "Mod",
  email: "mod@example.com",
  avatarUrl: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};
const memberUser = {
  id: "member-1",
  handle: "member",
  displayName: "Member",
  email: "member@example.com",
  avatarUrl: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("/api/admin/moderacao", () => {
  beforeEach(() => {
    resetForumStoreForTests();
    resetForumNotificationsStoreForTests();
    vi.resetAllMocks();
    vi.mocked(userCan).mockReturnValue(false);
    vi.mocked(recordAudit).mockResolvedValue(undefined as never);
  });

  it("GET rejeita sem sessão com 401", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await GET(
      new NextRequest("http://localhost/api/admin/moderacao"),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("GET rejeita utilizador sem permissão de moderação com 403", async () => {
    vi.mocked(currentUser).mockResolvedValue(memberUser as never);
    vi.mocked(userCan).mockReturnValue(false);

    const res = await GET(
      new NextRequest("http://localhost/api/admin/moderacao"),
    );
    expect(res.status).toBe(403);
  });

  it("GET lista denúncias abertas com 200 para moderador", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    await createForumThread({
      title: "Tópico denunciado",
      body: "Conteúdo.",
      category: "duvidas",
    });

    const res = await GET(
      new NextRequest("http://localhost/api/admin/moderacao?status=open"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.counts).toEqual({ open: 0, resolved: 0, dismissed: 0 });
    expect(body.reports).toEqual([]);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("PATCH rejeita sem sessão com 401", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await PATCH(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "PATCH",
        body: JSON.stringify({ reportId: "r-1", resolution: "resolved" }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it("PATCH rejeita sem permissão com 403", async () => {
    vi.mocked(currentUser).mockResolvedValue(memberUser as never);
    vi.mocked(userCan).mockReturnValue(false);

    const res = await PATCH(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "PATCH",
        body: JSON.stringify({ reportId: "r-1", resolution: "resolved" }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it("PATCH rejeita payload inválido com 400", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    const res = await PATCH(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "PATCH",
        body: JSON.stringify({}),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("PATCH rejeita resolution inválida com 400", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    const res = await PATCH(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "PATCH",
        body: JSON.stringify({ reportId: "r-1", resolution: "invalido" }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("PATCH resolve denúncia existente com 200 e registo de auditoria", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    const store = await (await import("@/lib/forum")).getForumNotifications();
    const created = await store.createReport({
      threadSlug: "topico-x",
      replyId: null,
      reporterUserId: "user-1",
      reason: "Conteúdo inadequado",
    });
    if (!created.ok) throw new Error("createReport failed");
    const reportId = created.report.id;

    const res = await PATCH(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "PATCH",
        body: JSON.stringify({ reportId, resolution: "resolved" }),
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.report.status).toBe("resolved");
    expect(body.report.resolvedBy).toBe("mod-1");

    expect(vi.mocked(recordAudit)).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "forum.report_resolved",
        actorId: "mod-1",
        targetType: "forum_report",
        targetId: reportId,
        metadata: { resolution: "resolved" },
      }),
    );
  });

  it("PATCH não inclui texto da denúncia nos metadados de auditoria", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    const store = await (await import("@/lib/forum")).getForumNotifications();
    const created = await store.createReport({
      threadSlug: "topico-x",
      replyId: null,
      reporterUserId: "user-1",
      reason: "Texto sensível da denúncia que não deve ir para auditoria",
    });
    if (!created.ok) throw new Error("createReport failed");

    await PATCH(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "PATCH",
        body: JSON.stringify({
          reportId: created.report.id,
          resolution: "dismissed",
        }),
      }),
    );

    const call = vi.mocked(recordAudit).mock.calls[0][0];
    expect(call.metadata).not.toHaveProperty("reason");
    expect(JSON.stringify(call.metadata)).not.toContain("sensível");
  });

  it("POST rejeita sem sessão com 401", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await POST(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "POST",
        body: JSON.stringify({
          action: "lock_thread",
          threadSlug: "topico-x",
        }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it("POST lock_thread bloqueia tópico com 200", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    const created = await createForumThread({
      title: "Tópico para bloquear",
      body: "Conteúdo do tópico para teste de bloqueio.",
      category: "duvidas",
    });
    if (!created.ok) throw new Error("createForumThread failed");
    const slug = created.thread.slug;

    const res = await POST(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "POST",
        body: JSON.stringify({ action: "lock_thread", threadSlug: slug }),
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.state.locked).toBe(true);

    expect(vi.mocked(recordAudit)).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "forum.thread_locked",
        actorId: "mod-1",
        targetType: "thread",
        targetId: slug,
        metadata: { threadSlug: slug },
      }),
    );
  });

  it("POST hide_reply oculta resposta com 200", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    const created = await createForumThread({
      title: "Tópico para ocultar resposta",
      body: "Conteúdo do tópico para teste de ocultação.",
      category: "duvidas",
    });
    if (!created.ok) throw new Error("createForumThread failed");
    const slug = created.thread.slug;

    const added = await addForumReply(slug, {
      author: "User",
      body: "Resposta inadequada",
    });
    if (!added.ok) throw new Error("addForumReply failed");
    const replyId = added.thread.replies[0].id;

    const res = await POST(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "POST",
        body: JSON.stringify({
          action: "hide_reply",
          threadSlug: slug,
          replyId,
        }),
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.state.hidden).toBe(true);
  });

  it("POST exige replyId para hide_reply", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    const res = await POST(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "POST",
        body: JSON.stringify({
          action: "hide_reply",
          threadSlug: "topico-x",
        }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("POST action inválida retorna 400", async () => {
    vi.mocked(currentUser).mockResolvedValue(modUser as never);
    vi.mocked(userCan).mockReturnValue(true);

    const res = await POST(
      new NextRequest("http://localhost/api/admin/moderacao", {
        method: "POST",
        body: JSON.stringify({
          action: "banir_usuario",
          threadSlug: "topico-x",
        }),
      }),
    );
    expect(res.status).toBe(400);
  });
});
