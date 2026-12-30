import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresIdentityStore } from "@/lib/auth/stores/postgres-identity";
import { createMemoryAuditStore } from "@/lib/admin/audit";
import { SESSION_COOKIE, hashSessionToken } from "@/lib/auth/tokens";

const db = new MemoryDialect();
const store = new PostgresIdentityStore(db);
const auditStore = createMemoryAuditStore();

vi.mock("@/lib/auth", () => ({
  authEnabled: vi.fn(() => true),
  currentUser: vi.fn(),
  getIdentityStore: vi.fn(),
}));

vi.mock("@/lib/admin/audit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/admin/audit")>();
  return {
    ...actual,
    getAuditStore: vi.fn(),
  };
});

vi.mock("@/lib/db/postgres", () => ({
  getPostgresDialect: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

import type { NextRequest } from "next/server";
import type { cookies as cookiesFn } from "next/headers";

type CookiesReturn = ReturnType<typeof cookiesFn>;
import { GET } from "./route";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { getAuditStore } from "@/lib/admin/audit";
import { getPostgresDialect } from "@/lib/db/postgres";
import { cookies } from "next/headers";

beforeAll(async () => {
  await migrate(db);
});

const user = {
  id: "u1",
  handle: "ana",
  displayName: "Ana",
  email: "ana@exemplo.pt",
  avatarUrl: null,
  nick: null,
  bio: null,
  signature: null,
  karma: 0,
  points: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const token = "raw-token-123";
const tokenHash = hashSessionToken(token);

const request: NextRequest = {
  cookies: {
    get: (name: string) =>
      name === SESSION_COOKIE ? { value: token } : undefined,
  },
} as unknown as NextRequest;

beforeEach(async () => {
  vi.clearAllMocks();
  await db.query(`delete from auth_identities`);
  await db.query(`delete from auth_sessions`);
  vi.mocked(authEnabled).mockReturnValue(true);
  vi.mocked(currentUser).mockResolvedValue(user);
  vi.mocked(getIdentityStore).mockResolvedValue(store);
  vi.mocked(getAuditStore).mockResolvedValue(auditStore);
  vi.mocked(getPostgresDialect).mockResolvedValue(db);
  vi.mocked(cookies).mockReturnValue(
    Promise.resolve({
      get: (name: string) =>
        name === SESSION_COOKIE ? { value: token } : undefined,
    } as unknown as CookiesReturn),
  );

  await store.createIdentity("u1", "github", "github-subject-42", null);
  await store.createSession(
    "u1",
    null,
    "github",
    tokenHash,
    new Date(Date.now() + 86400000).toISOString(),
  );
});

describe("GET /api/auth/exportar", () => {
  it("devolve 503 quando a autenticação não está configurada", async () => {
    vi.mocked(authEnabled).mockReturnValue(false);
    const res = await GET(request);
    expect(res.status).toBe(503);
  });

  it("devolve 401 sem sessão", async () => {
    vi.mocked(currentUser).mockResolvedValue(null);
    const res = await GET(request);
    expect(res.status).toBe(401);
  });

  it("exporta perfil, identidades, sessões, auditoria e contribuições sem segredos", async () => {
    const res = await GET(request);
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.profile).toMatchObject({
      id: "u1",
      handle: "ana",
      email: "ana@exemplo.pt",
    });

    expect(json.identities).toHaveLength(1);
    expect(json.identities[0].provider).toBe("github");
    expect(JSON.stringify(json)).not.toContain(tokenHash);
    expect(JSON.stringify(json)).not.toContain("github-subject-42");

    expect(json.sessions).toHaveLength(1);
    expect(json.sessions[0].authMethod).toBe("github");

    // Não deve conter segredos
    expect(JSON.stringify(json)).not.toContain("token_hash");
    expect(JSON.stringify(json)).not.toContain("secret_hash");
    expect(JSON.stringify(json)).not.toContain("code_hash");
    expect(JSON.stringify(json)).not.toContain("public_key_b64");
  });

  it("inclui exportadoAt no snapshot", async () => {
    const res = await GET(request);
    const json = await res.json();
    expect(json.exportedAt).toBeDefined();
    expect(new Date(json.exportedAt).toISOString()).toBe(json.exportedAt);
  });
});
