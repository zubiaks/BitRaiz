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

function request(url = "http://localhost/api/admin/audit") {
  return new Request(url);
}

describe("GET /api/admin/audit", () => {
  beforeAll(async () => {
    await migrate(db);
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);
    process.env.COMMUNITY_DATABASE_URL = "postgresql://test";
  });

  afterAll(() => {
    delete process.env.COMMUNITY_DATABASE_URL;
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    resetAuditStoreForTests();
    vi.mocked(currentUser).mockReset();
    vi.mocked(userCan).mockReset();
  });

  it("devolve 401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const response = await GET(request());

    expect(response.status).toBe(401);
  });

  it("devolve 403 sem permissão", async () => {
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(userCan).mockReturnValue(false);

    const response = await GET(request());

    expect(response.status).toBe(403);
  });

  it("lista eventos com metadata sanitizada, filtros e offset", async () => {
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(userCan).mockReturnValue(true);

    const store = createPostgresAuditStore(db);
    await store.write(
      createAuditEvent({
        action: "identity.linked",
        actorId: "u1",
        actorRole: "member",
        targetType: "identity",
        targetId: "i1",
        metadata: { email: "ana@example.com" },
        requestId: "req-1",
        ipHash: "ip-1",
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
    );
    await store.write(
      createAuditEvent({
        action: "session.revoked",
        actorId: "u2",
        targetType: "session",
        targetId: "s2",
        createdAt: "2026-01-01T00:01:00.000Z",
      }),
    );

    const latest = await GET(
      request("http://localhost/api/admin/audit?limit=1"),
    );
    const latestBody = await latest.json();
    expect(latest.status).toBe(200);
    expect(latestBody.count).toBe(1);
    expect(latestBody.entries[0].targetId).toBe("s2");
    expect(latestBody.entries[0].metadata).toEqual({});

    const filtered = await GET(
      request("http://localhost/api/admin/audit?actor_id=u1"),
    );
    const filteredBody = await filtered.json();
    expect(filteredBody.entries).toHaveLength(1);
    expect(filteredBody.entries[0].targetId).toBe("i1");
    expect(filteredBody.entries[0].metadata.email).toMatch(/^sha256:/);
    expect(filteredBody.entries[0].requestId).toBe("req-1");
    expect(filteredBody.entries[0].ipHash).toBe("ip-1");

    const paged = await GET(
      request("http://localhost/api/admin/audit?limit=1&offset=1"),
    );
    const pagedBody = await paged.json();
    expect(
      pagedBody.entries.map((entry: { targetId: string }) => entry.targetId),
    ).toEqual(["i1"]);
  });
});
