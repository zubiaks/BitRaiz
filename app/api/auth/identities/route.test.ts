import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresIdentityStore } from "@/lib/auth/stores/postgres-identity";

// Mock de crypto.randomUUID para IDs determinísticos e evitar flake em
// asserções de exclusão de providerSubject (ex.: "111", "222") no JSON.
let uuidCounter = 0;
vi.stubGlobal("crypto", {
  randomUUID: () => `test-uuid-${uuidCounter++}`,
} as unknown as Crypto);

const db = new MemoryDialect();
const store = new PostgresIdentityStore(db);

vi.mock("@/lib/auth", () => ({
  authEnabled: vi.fn(() => true),
  currentUser: vi.fn(),
  getIdentityStore: vi.fn(),
}));

import { GET } from "./route";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";

beforeAll(async () => {
  await migrate(db);
});

const user = {
  id: "u1",
  handle: "ana",
  displayName: "Ana",
  email: null,
  avatarUrl: null,
  nick: null,
  bio: null,
  signature: null,
  karma: 0,
  points: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("GET /api/auth/identities", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await db.query(`delete from auth_identities`);
    vi.mocked(authEnabled).mockReturnValue(true);
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(getIdentityStore).mockResolvedValue(store);
  });

  it("devolve 503 quando a autenticação não está configurada", async () => {
    vi.mocked(authEnabled).mockReturnValue(false);

    const res = await GET();
    expect(res.status).toBe(503);
  });

  it("devolve 401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);

    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("lista métodos sem sujeito de provedor nem e-mail", async () => {
    await store.createIdentity("u1", "github", "111", "ana@exemplo.pt");
    await store.createIdentity("u1", "magic_link", null, "outro@exemplo.pt");

    const res = await GET();
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.identities).toHaveLength(2);
    expect(json.identities[0]).toMatchObject({
      provider: "github",
      label: "GitHub",
    });
    expect(json.identities[1]).toMatchObject({
      provider: "magic_link",
      label: "Link mágico",
    });
    expect(JSON.stringify(json)).not.toContain("ana@exemplo.pt");
    expect(JSON.stringify(json)).not.toContain("111");
    expect(JSON.stringify(json)).not.toContain("222");
  });

  it("devolve lista vazia para utilizador sem métodos", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ identities: [] });
  });
});
