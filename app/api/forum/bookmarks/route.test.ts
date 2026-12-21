import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST, DELETE } from "./route";
import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
}));

vi.mock("@/lib/db/postgres", () => ({
  getPostgresDialect: vi.fn(),
}));

describe("/api/forum/bookmarks", () => {
  let db: MemoryDialect;

  beforeEach(async () => {
    vi.resetAllMocks();
    db = new MemoryDialect();
    await migrate(db);
    vi.mocked(getPostgresDialect).mockResolvedValue(db);
  });

  it("devolve 401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await GET(
      new NextRequest("http://localhost/api/forum/bookmarks"),
    );
    expect(res.status).toBe(401);
  });

  it("GET lista bookmarks vazios", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "ana",
    } as never);

    const res = await GET(
      new NextRequest("http://localhost/api/forum/bookmarks"),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.bookmarks).toEqual([]);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("POST adiciona bookmark e GET confirma", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "ana",
    } as never);

    const postRes = await POST(
      new NextRequest("http://localhost/api/forum/bookmarks", {
        method: "POST",
        body: JSON.stringify({ threadSlug: "slug-um" }),
      }),
    );
    expect(postRes.status).toBe(200);

    const getRes = await GET(
      new NextRequest(
        "http://localhost/api/forum/bookmarks?threadSlug=slug-um",
      ),
    );
    expect(getRes.status).toBe(200);
    const json = await getRes.json();
    expect(json.bookmarked).toBe(true);
  });

  it("POST é idempotente", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "ana",
    } as never);

    await POST(
      new NextRequest("http://localhost/api/forum/bookmarks", {
        method: "POST",
        body: JSON.stringify({ threadSlug: "slug-dois" }),
      }),
    );
    const postRes = await POST(
      new NextRequest("http://localhost/api/forum/bookmarks", {
        method: "POST",
        body: JSON.stringify({ threadSlug: "slug-dois" }),
      }),
    );
    expect(postRes.status).toBe(200);

    const getRes = await GET(
      new NextRequest(
        "http://localhost/api/forum/bookmarks?threadSlug=slug-dois",
      ),
    );
    const json = await getRes.json();
    expect(json.bookmarked).toBe(true);
  });

  it("DELETE remove bookmark", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "ana",
    } as never);

    await POST(
      new NextRequest("http://localhost/api/forum/bookmarks", {
        method: "POST",
        body: JSON.stringify({ threadSlug: "slug-tres" }),
      }),
    );

    const delRes = await DELETE(
      new NextRequest("http://localhost/api/forum/bookmarks", {
        method: "DELETE",
        body: JSON.stringify({ threadSlug: "slug-tres" }),
      }),
    );
    expect(delRes.status).toBe(200);

    const getRes = await GET(
      new NextRequest(
        "http://localhost/api/forum/bookmarks?threadSlug=slug-tres",
      ),
    );
    const json = await getRes.json();
    expect(json.bookmarked).toBe(false);
  });

  it("rejeita slug inválido com 400", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "ana",
    } as never);

    const res = await POST(
      new NextRequest("http://localhost/api/forum/bookmarks", {
        method: "POST",
        body: JSON.stringify({ threadSlug: "ab" }),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("GET com filtro threadSlug devolve bookmarked=false quando não existe", async () => {
    vi.mocked(currentUser).mockResolvedValue({
      id: "user-1",
      handle: "ana",
    } as never);

    const res = await GET(
      new NextRequest(
        "http://localhost/api/forum/bookmarks?threadSlug=slug-inexistente",
      ),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.bookmarked).toBe(false);
  });
});
