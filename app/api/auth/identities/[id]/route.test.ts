import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresIdentityStore } from "@/lib/auth/stores/postgres-identity";
import { DELETE } from "./route";

const db = new MemoryDialect();
const store = new PostgresIdentityStore(db);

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
  createdAt: "2026-01-01T00:00:00.000Z",
};

function req(identityId: string) {
  return new NextRequest(`http://localhost/api/auth/identities/${identityId}`, {
    method: "DELETE",
  });
}

describe("DELETE /api/auth/identities/[id]", () => {
  beforeAll(async () => {
    await migrate(db);
  });

  beforeEach(() => {
    vi.mocked(currentUser).mockResolvedValue(user);
    vi.mocked(getIdentityStore).mockResolvedValue(store);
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
});
