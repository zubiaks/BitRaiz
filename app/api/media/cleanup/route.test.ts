import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { currentUser } from "@/lib/auth";
import { userCan } from "@/lib/forum/access";
import { cleanupOrphanedMediaUploads } from "@/lib/media/uploads";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
}));
vi.mock("@/lib/forum/access", () => ({
  userCan: vi.fn(),
}));
vi.mock("@/lib/media/uploads", () => ({
  cleanupOrphanedMediaUploads: vi.fn(),
}));

const CRON = "cron-super-segredo";
const cronReq = (method: "GET" | "POST") =>
  new NextRequest("http://localhost/api/media/cleanup", {
    method,
    headers: { authorization: `Bearer ${CRON}` },
  });

describe("/api/media/cleanup", () => {
  const cleanupMock = vi.mocked(cleanupOrphanedMediaUploads);
  const currentUserMock = vi.mocked(currentUser);
  const userCanMock = vi.mocked(userCan);

  beforeEach(() => {
    process.env.CRON_SECRET = CRON;
    vi.clearAllMocks();
    cleanupMock.mockResolvedValue({ deletedKeys: ["a", "b"] } as never);
  });

  afterEach(() => {
    delete process.env.CRON_SECRET;
  });

  it("cron com Bearer CRON_SECRET executa sem sessão (GET)", async () => {
    currentUserMock.mockResolvedValue(null);
    const res = await GET(cronReq("GET"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ cleaned: 2, keys: ["a", "b"] });
    expect(cleanupMock).toHaveBeenCalledWith(24);
  });

  it("cron com Bearer CRON_SECRET executa sem sessão (POST)", async () => {
    currentUserMock.mockResolvedValue(null);
    const res = await POST(cronReq("POST"));
    expect(res.status).toBe(200);
    expect(cleanupMock).toHaveBeenCalledTimes(1);
  });

  it("sem sessão e sem Bearer devolve 401 sem-sessao", async () => {
    currentUserMock.mockResolvedValue(null);
    const res = await GET(
      new NextRequest("http://localhost/api/media/cleanup", { method: "GET" }),
    );
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "sem-sessao" });
    expect(cleanupMock).not.toHaveBeenCalled();
  });

  it("Bearer errado sem sessão devolve 401 (não é cron)", async () => {
    currentUserMock.mockResolvedValue(null);
    const res = await GET(
      new NextRequest("http://localhost/api/media/cleanup", {
        method: "GET",
        headers: { authorization: "Bearer errado" },
      }),
    );
    expect(res.status).toBe(401);
    expect(cleanupMock).not.toHaveBeenCalled();
  });

  it("moderador com sessão e sem Bearer continua a funcionar", async () => {
    currentUserMock.mockResolvedValue({ id: "mod-1" } as never);
    userCanMock.mockReturnValue(true);
    const res = await GET(
      new NextRequest("http://localhost/api/media/cleanup", { method: "GET" }),
    );
    expect(res.status).toBe(200);
    expect(userCanMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: "mod-1" }),
      "forum:moderate",
    );
  });

  it("sessão sem permissão devolve 403", async () => {
    currentUserMock.mockResolvedValue({ id: "u-1" } as never);
    userCanMock.mockReturnValue(false);
    const res = await GET(
      new NextRequest("http://localhost/api/media/cleanup", { method: "GET" }),
    );
    expect(res.status).toBe(403);
    expect(cleanupMock).not.toHaveBeenCalled();
  });

  it("sem CRON_SECRET configurado, o Bearer não é aceito como cron", async () => {
    delete process.env.CRON_SECRET;
    currentUserMock.mockResolvedValue(null);
    const res = await GET(cronReq("GET"));
    expect(res.status).toBe(401);
    expect(cleanupMock).not.toHaveBeenCalled();
  });
});
