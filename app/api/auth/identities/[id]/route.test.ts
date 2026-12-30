import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresIdentityStore } from "@/lib/auth/stores/postgres-identity";
import { hashSessionToken, SESSION_COOKIE } from "@/lib/auth/tokens";
import { DELETE } from "./route";

let db: MemoryDialect;
let store: PostgresIdentityStore;
let currentToken = "";

vi.mock("@/lib/auth", () => ({
  authEnabled: () => true,
  currentUser: vi.fn(),
  getIdentityStore: vi.fn(),
}));

import { currentUser, getIdentityStore } from "@/lib/auth";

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

function req(identityId: string) {
  const headers = new Headers();
  if (currentToken) {
    headers.set("cookie", `${SESSION_COOKIE}=${currentToken}`);
  }
  return new NextRequest(`http://localhost/api/auth/identities/${identityId}`, {
    method: "DELETE",
    headers,
  });
}

describe("DELETE /api/auth/identities/[id]", () => {
  beforeEach(async () => {
    db = new MemoryDialect();
    await migrate(db);
    store = new PostgresIdentityStore(db);
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(getIdentityStore).mockResolvedValue(store);

    const token = `sessao-identidade-${randomUUID()}`;
    const tokenHash = hashSessionToken(token);
    await store.createSession(
      "u1",
      null,
      "github",
      tokenHash,
      new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    );
    currentToken = token;
  });

  it("desassocia e regista identity.unlinked, bloqueando o último método", async () => {
    await store.createIdentity("u1", "github", "111", "a@x.pt");
    await store.createIdentity("u1", "gitlab", "222", "b@x.pt");

    const gh = (await store.findIdentityByProvider("github", "111"))!;
    const gl = (await store.findIdentityByProvider("gitlab", "222"))!;

    const first = await DELETE(req(gh.id), {
      params: Promise.resolve({ id: gh.id }),
    });
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ unlinked: true, identityId: gh.id });

    const second = await DELETE(req(gl.id), {
      params: Promise.resolve({ id: gl.id }),
    });
    expect(second.status).toBe(409);

    const { rows } = await db.query(
      `select * from audit_events
        where action = $1 and actor_id = $2
        order by created_at desc`,
      ["identity.unlinked", "u1"],
    );

    expect(rows).toHaveLength(2);

    const events = rows.map((row) => ({
      targetId: String(row.target_id),
      reason: String(
        (JSON.parse(row.metadata as string) as Record<string, unknown>)
          .reason ?? "",
      ),
      provider: String(
        (JSON.parse(row.metadata as string) as Record<string, unknown>)
          .provider ?? "",
      ),
    }));
    expect(
      events.filter((event) => event.reason === "last_method_blocked"),
    ).toHaveLength(1);
    expect(events.filter((event) => event.provider === "github")).toHaveLength(
      1,
    );
    expect(events.filter((event) => event.provider === "gitlab")).toHaveLength(
      1,
    );
    expect(
      events.every(
        (event) => event.targetId === gh.id || event.targetId === gl.id,
      ),
    ).toBe(true);
  });

  it("exige autenticação recente e não desassocia com sessão antiga", async () => {
    const staleToken = "sessao-identidade-antiga";
    const staleHash = hashSessionToken(staleToken);
    await db.query(
      `insert into auth_sessions
         (id, user_id, identity_id, token_hash, auth_method, ip_hash, user_agent_hash,
          created_at, authenticated_at, expires_at)
       values ($1, $2, null, $3, 'github', null, null, $4, $5, $6)`,
      [
        `sess-${staleHash.slice(0, 8)}`,
        "u1",
        staleHash,
        new Date().toISOString(),
        new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      ],
    );
    currentToken = staleToken;

    const gh = await store.createIdentity(
      "u1",
      "github",
      "stale-111",
      "stale@x.pt",
    );
    const res = await DELETE(req(gh.id), {
      params: Promise.resolve({ id: gh.id }),
    });

    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("reauth_required");
    expect(
      await store.findIdentityByProvider("github", "stale-111"),
    ).not.toBeNull();
  });
});
