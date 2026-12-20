import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { PostgresIdentityStore } from "@/lib/auth/stores/postgres-identity";
import { PostgresWebauthnStore } from "@/lib/auth/stores/postgres-webauthn";
import { PostgresAuthStore } from "@/lib/auth/stores/postgres-store";

const db = new MemoryDialect();
const authStore = new PostgresAuthStore(db);
const identityStore = new PostgresIdentityStore(db);
const webauthnStore = new PostgresWebauthnStore(db);

beforeAll(async () => {
  await migrate(db);
});

beforeEach(async () => {
  vi.clearAllMocks();
  await db.query(`delete from sessions`);
  await db.query(`delete from auth_sessions`);
  await db.query(`delete from account_link_challenges`);
  await db.query(`delete from webauthn_challenges`);
  await db.query(`delete from recovery_codes`);
});

const now = new Date().toISOString();

async function insertAuthSession(id: string, expiresAt: string) {
  await db.query(
    `insert into auth_sessions (id, user_id, token_hash, auth_method, created_at, last_seen_at, expires_at)
     values ($1, 'u1', 'hash', 'github', $2, $2, $3)`,
    [id, now, expiresAt],
  );
}

async function insertLinkChallenge(id: string, expiresAt: string) {
  await db.query(
    `insert into account_link_challenges (id, user_id, target_provider, token_hash, expires_at)
     values ($1, 'u1', 'github', 'hash', $2)`,
    [id, expiresAt],
  );
}

async function insertWebauthnChallenge(id: string, expiresAt: string) {
  await db.query(
    `insert into webauthn_challenges (id, user_id, purpose, challenge_hash, expires_at)
     values ($1, 'u1', 'authentication', 'hash', $2)`,
    [id, expiresAt],
  );
}

async function insertRecoveryCode(id: string, usedAt: string | null) {
  await db.query(
    `insert into recovery_codes (id, user_id, code_hash, used_at)
     values ($1, 'u1', 'hash', $2)`,
    [id, usedAt],
  );
}

describe("PostgresIdentityStore.pruneExpiredAuthSessions", () => {
  it("remove sessões expiradas e revogadas", async () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    const future = new Date(Date.now() + 86400000).toISOString();

    await insertAuthSession("sess-exp", past);
    await insertAuthSession("sess-revoked", future);
    await db.query(`update auth_sessions set revoked_at = $1 where id = $2`, [
      now,
      "sess-revoked",
    ]);
    await insertAuthSession("sess-valid", future);

    const removed = await identityStore.pruneExpiredAuthSessions();
    expect(removed).toBe(2);

    const { rows } = await db.query(
      `select id from auth_sessions where id = 'sess-valid'`,
    );
    expect(rows).toHaveLength(1);
  });
});

describe("PostgresIdentityStore.pruneExpiredLinkChallenges", () => {
  it("remove desafios expirados", async () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    const future = new Date(Date.now() + 86400000).toISOString();

    await insertLinkChallenge("chal-exp", past);
    await insertLinkChallenge("chal-valid", future);

    const removed = await identityStore.pruneExpiredLinkChallenges();
    expect(removed).toBe(1);

    const { rows } = await db.query(
      `select id from account_link_challenges where id = 'chal-valid'`,
    );
    expect(rows).toHaveLength(1);
  });
});

describe("PostgresWebauthnStore.pruneExpiredChallenges", () => {
  it("remove desafios WebAuthn expirados", async () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    const future = new Date(Date.now() + 86400000).toISOString();

    await insertWebauthnChallenge("web-exp", past);
    await insertWebauthnChallenge("web-valid", future);

    const removed = await webauthnStore.pruneExpiredChallenges();
    expect(removed).toBe(1);

    const { rows } = await db.query(
      `select id from webauthn_challenges where id = 'web-valid'`,
    );
    expect(rows).toHaveLength(1);
  });
});

describe("PostgresWebauthnStore.pruneUsedRecoveryCodes", () => {
  it("remove códigos de recuperação usados", async () => {
    await insertRecoveryCode("code-used", now);
    await insertRecoveryCode("code-unused", null);

    const removed = await webauthnStore.pruneUsedRecoveryCodes();
    expect(removed).toBe(1);

    const { rows } = await db.query(
      `select id from recovery_codes where id = 'code-unused'`,
    );
    expect(rows).toHaveLength(1);
  });
});

describe("PostgresAuthStore.pruneExpiredSessions", () => {
  it("remove sessões antigas expiradas", async () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    const future = new Date(Date.now() + 86400000).toISOString();

    await db.query(
      `insert into sessions (token, user_id, created_at, expires_at)
       values ('t1', 'u1', $1, $2)`,
      [now, past],
    );
    await db.query(
      `insert into sessions (token, user_id, created_at, expires_at)
       values ('t2', 'u1', $1, $2)`,
      [now, future],
    );

    const removed = await authStore.pruneExpiredSessions();
    expect(removed).toBe(1);

    const { rows } = await db.query(
      `select id from sessions where token = 't2'`,
    );
    expect(rows).toHaveLength(1);
  });
});
