import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import * as postgresModule from "@/lib/db/postgres";
import {
  createAuditEvent,
  createPostgresAuditStore,
  resetAuditStoreForTests,
} from "@/lib/admin/audit";
import { GET } from "./route";
import { currentUser } from "@/lib/auth";
import { userCan } from "@/lib/forum/access";

vi.mock("@/lib/auth", () => ({ currentUser: vi.fn() }));
vi.mock("@/lib/forum/access", () => ({ userCan: vi.fn() }));

const db = new MemoryDialect();

const user = {
  id: "u1",
  handle: "u1",
  displayName: "U1",
  email: null,
  avatarUrl: null,
  nick: null,
  bio: null,
  signature: null,
  karma: 0,
  points: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
};

function request(url = "http://localhost/api/admin/auditoria") {
  return new Request(url);
}

async function seedStore() {
  const store = createPostgresAuditStore(db);
  await store.write(
    createAuditEvent({
      action: "thread.locked",
      actorId: "u1",
      actorRole: "mod",
      targetType: "thread",
      targetId: "t-ana",
      metadata: { threadSlug: "slug-ana", moderator: "u1" },
      createdAt: "2026-01-01T10:00:00.000Z",
    }),
  );
  await store.write(
    createAuditEvent({
      action: "forum.reply_hidden",
      actorId: "u2",
      actorRole: "mod",
      targetType: "thread",
      targetId: "t-bruno",
      metadata: { threadSlug: "slug-bruno" },
      createdAt: "2026-01-02T10:00:00.000Z",
    }),
  );
  await store.write(
    createAuditEvent({
      action: "account.erased",
      actorId: "u1",
      actorRole: "admin",
      targetType: "account",
      targetId: "u3",
      createdAt: "2026-01-03T10:00:00.000Z",
    }),
  );
  return store;
}

describe("GET /api/admin/auditoria", () => {
  beforeAll(async () => {
    await migrate(db);
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);
    process.env.COMMUNITY_DATABASE_URL = "postgresql://test";
  });

  afterAll(() => {
    delete process.env.COMMUNITY_DATABASE_URL;
    vi.restoreAllMocks();
  });

  beforeEach(async () => {
    resetAuditStoreForTests();
    vi.mocked(currentUser).mockReset();
    vi.mocked(userCan).mockReset();
    await db.query("delete from audit_events");
  });

  it("devolve 401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const response = await GET(request());

    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("devolve 403 sem permissão de auditoria", async () => {
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(userCan).mockReturnValue(false);

    const response = await GET(request());

    expect(response.status).toBe(403);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("lista eventos com filtros combinados e paginação", async () => {
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(userCan).mockReturnValue(true);
    await seedStore();

    const all = await GET(request());
    const allBody = await all.json();
    expect(all.status).toBe(200);
    expect(allBody.count).toBe(3);
    expect(all.headers.get("Cache-Control")).toBe("no-store");

    const byAction = await GET(
      request("http://localhost/api/admin/auditoria?action=thread.locked"),
    );
    const byActionBody = await byAction.json();
    expect(byActionBody.entries).toHaveLength(1);
    expect(byActionBody.entries[0].targetId).toBe("t-ana");

    const byActor = await GET(
      request("http://localhost/api/admin/auditoria?actorUserId=u2"),
    );
    const byActorBody = await byActor.json();
    expect(byActorBody.entries).toHaveLength(1);
    expect(byActorBody.entries[0].action).toBe("forum.reply_hidden");

    const byThread = await GET(
      request("http://localhost/api/admin/auditoria?threadSlug=slug-bruno"),
    );
    const byThreadBody = await byThread.json();
    expect(byThreadBody.entries).toHaveLength(1);
    expect(byThreadBody.entries[0].targetId).toBe("t-bruno");

    const byRange = await GET(
      request(
        "http://localhost/api/admin/auditoria?from=2026-01-02T00:00:00.000Z&to=2026-01-02T23:59:59.999Z",
      ),
    );
    const byRangeBody = await byRange.json();
    expect(byRangeBody.entries).toHaveLength(1);
    expect(byRangeBody.entries[0].action).toBe("forum.reply_hidden");

    const paged = await GET(
      request("http://localhost/api/admin/auditoria?limit=1&offset=1"),
    );
    const pagedBody = await paged.json();
    expect(pagedBody.entries).toHaveLength(1);
    expect(pagedBody.limit).toBe(1);
    expect(pagedBody.offset).toBe(1);
  });

  it("export CSV respeita o allowlist de campos e não vaza PII", async () => {
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(userCan).mockReturnValue(true);
    await seedStore();

    const response = await GET(
      request("http://localhost/api/admin/auditoria?format=csv"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/csv");
    expect(response.headers.get("Content-Disposition")).toContain(
      'attachment; filename="auditoria-',
    );
    expect(response.headers.get("Cache-Control")).toBe("no-store");

    const body = await response.text();
    const lines = body.trim().split("\n");
    expect(lines[0]).toBe(
      "id,action,actorUserId,targetType,targetId,threadSlug,replyId,resolution,reasonCode,createdAt",
    );
    expect(lines).toHaveLength(4); // header + 3 entries
    // Não deve conter e-mail nem IP bruto
    expect(body).not.toMatch(/@/);
    expect(body).not.toMatch(/ip-/);
  });

  it("export JSONL respeita o allowlist de campos", async () => {
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(userCan).mockReturnValue(true);
    await seedStore();

    const response = await GET(
      request("http://localhost/api/admin/auditoria?format=jsonl"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/jsonl");
    expect(response.headers.get("Cache-Control")).toBe("no-store");

    const body = await response.text();
    const lines = body.trim().split("\n").filter(Boolean);
    expect(lines).toHaveLength(3);
    const parsed = lines.map((line) => JSON.parse(line));
    const fields = new Set(Object.keys(parsed[0]));
    expect(fields).toEqual(
      new Set([
        "id",
        "action",
        "actorUserId",
        "targetType",
        "targetId",
        "threadSlug",
        "replyId",
        "resolution",
        "reasonCode",
        "createdAt",
      ]),
    );
    // actorRole, requestId, ipHash, metadata não aparecem na exportação
    expect(parsed[0].actorRole).toBeUndefined();
    expect(parsed[0].requestId).toBeUndefined();
    expect(parsed[0].ipHash).toBeUndefined();
    expect(parsed[0].metadata).toBeUndefined();
  });

  it("formato inválido devolve JSON em vez de exportação", async () => {
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(userCan).mockReturnValue(true);
    await seedStore();

    const response = await GET(
      request("http://localhost/api/admin/auditoria?format=xml"),
    );
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.count).toBe(3);
    expect(Array.isArray(body.entries)).toBe(true);
  });
});
