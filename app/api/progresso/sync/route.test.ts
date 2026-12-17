import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { GET, POST } from "@/app/api/progresso/sync/route";
import * as postgresModule from "@/lib/db/postgres";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const SESSION_TOKEN = "sessao-teste-valida-123";

function makeRequest(
  url: string,
  options?: {
    method?: "GET" | "POST";
    body?: unknown;
    headers?: Record<string, string>;
    cookieToken?: string;
  },
): NextRequest {
  const headers = new Headers(options?.headers);
  if (options?.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  if (options?.cookieToken) {
    headers.set("cookie", `bitraiz_session=${options.cookieToken}`);
  }

  return new NextRequest(url, {
    method: options?.method ?? (options?.body !== undefined ? "POST" : "GET"),
    headers,
    body:
      options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

async function setupMemoryDbWithUserAndSession(): Promise<MemoryDialect> {
  const db = new MemoryDialect();
  await migrate(db);

  await db.query(
    `insert into users (id, handle, display_name, email) values ($1, $2, $3, $4)`,
    [USER_ID, "ana", "Ana Teste", "ana@exemplo.pt"],
  );

  await db.query(
    `insert into sessions (token, user_id, expires_at) values ($1, $2, $3)`,
    [SESSION_TOKEN, USER_ID, new Date(Date.now() + 60 * 60 * 1000)],
  );

  return db;
}

describe("app/api/progresso/sync", () => {
  const originalDbUrl = process.env.COMMUNITY_DATABASE_URL;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.COMMUNITY_DATABASE_URL = "postgres://local-test/bitraiz";
  });

  afterEach(() => {
    if (originalDbUrl === undefined) {
      delete process.env.COMMUNITY_DATABASE_URL;
    } else {
      process.env.COMMUNITY_DATABASE_URL = originalDbUrl;
    }
  });

  it("devolve 503 no GET e no POST quando COMMUNITY_DATABASE_URL não está definida", async () => {
    delete process.env.COMMUNITY_DATABASE_URL;

    const getRes = await GET(
      makeRequest("http://localhost/api/progresso/sync"),
    );
    expect(getRes.status).toBe(503);

    const postRes = await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        body: { reading: [] },
      }),
    );
    expect(postRes.status).toBe(503);
  });

  it("devolve 401 quando não existe sessão válida", async () => {
    const db = await setupMemoryDbWithUserAndSession();
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);

    const getRes = await GET(
      makeRequest("http://localhost/api/progresso/sync"),
    );
    expect(getRes.status).toBe(401);

    const postRes = await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        cookieToken: "token-invalido",
        body: { reading: [] },
      }),
    );
    expect(postRes.status).toBe(401);
  });

  it("aplica união aditiva no progresso de leitura (first_read_at, last_read_at, read_count)", async () => {
    const db = await setupMemoryDbWithUserAndSession();
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);

    await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        cookieToken: SESSION_TOKEN,
        body: {
          reading: [
            {
              articleSlug: "arp-explicado",
              firstReadAt: "2026-12-10T10:00:00.000Z",
              lastReadAt: "2026-12-10T10:15:00.000Z",
              readCount: 1,
              updatedAt: "2026-12-10T10:15:00.000Z",
            },
          ],
        },
      }),
    );

    const res = await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        cookieToken: SESSION_TOKEN,
        body: {
          reading: [
            {
              articleSlug: "arp-explicado",
              firstReadAt: "2026-12-12T08:00:00.000Z",
              lastReadAt: "2026-12-12T09:30:00.000Z",
              readCount: 3,
              updatedAt: "2026-12-12T09:30:00.000Z",
            },
          ],
        },
      }),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.reading).toHaveLength(1);

    const item = json.reading[0];
    expect(item.article_slug).toBe("arp-explicado");
    expect(new Date(item.first_read_at).toISOString()).toBe(
      "2026-12-10T10:00:00.000Z",
    );
    expect(new Date(item.last_read_at).toISOString()).toBe(
      "2026-12-12T09:30:00.000Z",
    );
    expect(item.read_count).toBe(3);
  });

  it("mantém progressão monotónica em laboratórios: concluído não regride para in_progress e junta passos", async () => {
    const db = await setupMemoryDbWithUserAndSession();
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);

    await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        cookieToken: SESSION_TOKEN,
        body: {
          labs: [
            {
              labSlug: "laboratorio-001-primeiro-repositorio",
              status: "completed",
              completedSteps: ["passo-1", "passo-2"],
              startedAt: "2026-12-01T10:00:00.000Z",
              completedAt: "2026-12-01T11:00:00.000Z",
              updatedAt: "2026-12-01T11:00:00.000Z",
            },
          ],
        },
      }),
    );

    const res = await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        cookieToken: SESSION_TOKEN,
        body: {
          labs: [
            {
              labSlug: "laboratorio-001-primeiro-repositorio",
              status: "in_progress",
              completedSteps: ["passo-2", "passo-3"],
              startedAt: "2026-12-02T09:00:00.000Z",
              updatedAt: "2026-12-05T14:00:00.000Z",
            },
          ],
        },
      }),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.labs).toHaveLength(1);

    const lab = json.labs[0];
    expect(lab.status).toBe("completed");
    expect(lab.completed_steps).toEqual(["passo-1", "passo-2", "passo-3"]);
    expect(new Date(lab.completed_at).toISOString()).toBe(
      "2026-12-01T11:00:00.000Z",
    );
  });

  it("faz união aditiva em coleções e itens e respeita deleted_at quando updated_at é mais recente", async () => {
    const db = await setupMemoryDbWithUserAndSession();
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);

    await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        cookieToken: SESSION_TOKEN,
        body: {
          collections: [
            {
              id: "col-redes",
              title: "Redes Essenciais",
              description: "Base TCP/IP",
              sortOrder: 1,
              updatedAt: "2026-12-10T12:00:00.000Z",
            },
          ],
          collectionItems: [
            {
              collectionId: "col-redes",
              itemSlug: "arp-explicado",
              updatedAt: "2026-12-10T12:05:00.000Z",
            },
            {
              collectionId: "col-redes",
              itemSlug: "dns-basico",
              updatedAt: "2026-12-10T12:06:00.000Z",
            },
          ],
        },
      }),
    );

    // Adiciona um item novo e marca o item antigo como removido via deleted_at mais recente
    const res = await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        cookieToken: SESSION_TOKEN,
        body: {
          collectionItems: [
            {
              collectionId: "col-redes",
              itemSlug: "arp-explicado",
              updatedAt: "2026-12-11T15:00:00.000Z",
              deletedAt: "2026-12-11T15:00:00.000Z",
            },
            {
              collectionId: "col-redes",
              itemSlug: "subnetting-cidr",
              updatedAt: "2026-12-11T15:10:00.000Z",
            },
          ],
        },
      }),
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.collections).toHaveLength(1);
    expect(json.collectionItems).toHaveLength(3);

    const arpItem = json.collectionItems.find(
      (i: { item_slug: string }) => i.item_slug === "arp-explicado",
    );
    const dnsItem = json.collectionItems.find(
      (i: { item_slug: string }) => i.item_slug === "dns-basico",
    );
    const cidrItem = json.collectionItems.find(
      (i: { item_slug: string }) => i.item_slug === "subnetting-cidr",
    );

    expect(arpItem.deleted_at).not.toBeNull();
    expect(dnsItem.deleted_at).toBeNull();
    expect(cidrItem.deleted_at).toBeNull();
  });

  it("filtra alterações incrementais no GET através do parâmetro since", async () => {
    const db = await setupMemoryDbWithUserAndSession();
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);

    await POST(
      makeRequest("http://localhost/api/progresso/sync", {
        cookieToken: SESSION_TOKEN,
        body: {
          reading: [
            {
              articleSlug: "artigo-antigo",
              updatedAt: "2026-12-01T10:00:00.000Z",
            },
            {
              articleSlug: "artigo-novo",
              updatedAt: "2026-12-15T10:00:00.000Z",
            },
          ],
        },
      }),
    );

    const getRes = await GET(
      makeRequest(
        "http://localhost/api/progresso/sync?since=2026-12-10T00:00:00.000Z",
        {
          cookieToken: SESSION_TOKEN,
        },
      ),
    );

    expect(getRes.status).toBe(200);
    const json = await getRes.json();
    expect(json.reading).toHaveLength(1);
    expect(json.reading[0].article_slug).toBe("artigo-novo");
  });
});
