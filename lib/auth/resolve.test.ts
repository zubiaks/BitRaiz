import { describe, expect, it } from "vitest";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { makeTestStore } from "@/lib/auth/test-identity-store";
import { resolveAuthOrLink, completeLink } from "@/lib/auth/resolve";
import type { LinkResolution } from "@/lib/auth/identities";

async function makeStore() {
  const db = new MemoryDialect();
  await migrate(db);
  return { db, store: makeTestStore(db) };
}

const ANA_ID = "u-ana";
const BRUNO_ID = "u-bruno";
const FIXED_NOW = "2026-12-19T18:00:00.000Z";

async function seedUsers(db: MemoryDialect) {
  await db.query(
    `insert into users (id, handle, display_name, email, provider, provider_id, created_at)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [ANA_ID, "ana", "Ana", "ana@example.com", "github", "1", FIXED_NOW],
  );
  await db.query(
    `insert into users (id, handle, display_name, email, provider, provider_id, created_at)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [BRUNO_ID, "bruno", "Bruno", "bruno@example.com", "github", "2", FIXED_NOW],
  );
}

async function seedIdentity(
  db: MemoryDialect,
  userId: string,
  provider: string,
  subject: string,
  email?: string,
) {
  const id = `idt-${provider}-${subject}`;
  await db.query(
    `insert into auth_identities (id, user_id, provider, provider_subject, email_normalized, created_at)
     values ($1, $2, $3, $4, $5, $6)`,
    [id, userId, provider, subject, email ?? null, FIXED_NOW],
  );
  return id;
}

const future = (minutes = 10) =>
  new Date(Date.now() + minutes * 60 * 1000).toISOString();

describe("resolveAuthOrLink", () => {
  it("primeiro login: cria usuário + identência e devolve signed_in", async () => {
    const { store } = await makeStore();

    const result = await resolveAuthOrLink(store, {
      provider: "github",
      providerSubject: "gh-123",
      email: "ana@example.com",
      currentUserId: null,
    });

    expect(result.kind).toBe("signed_in");
    const signedIn = result as Extract<LinkResolution, { kind: "signed_in" }>;
    expect(signedIn.userId).toBeDefined();
    expect(signedIn.identityId).toBeDefined();

    const identidade = await store.findIdentityByProvider("github", "gh-123");
    expect(identidade).not.toBeNull();
    expect(identidade!.userId).toBe(signedIn.userId);
    expect(identidade!.emailNormalized).toBe("ana@example.com");
  });

  it("identidade já conhecida: signed_in idempotente", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);
    await seedIdentity(db, ANA_ID, "github", "gh-123", "ana@example.com");

    const result = await resolveAuthOrLink(store, {
      provider: "github",
      providerSubject: "gh-123",
      email: "ana@example.com",
      currentUserId: null,
    });

    expect(result.kind).toBe("signed_in");
    const signedIn = result as Extract<LinkResolution, { kind: "signed_in" }>;
    expect(signedIn.userId).toBe(ANA_ID);
  });

  it("sem identidade, mas utilizador existente por provedor/subject: cria identidade nessa conta", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db); // Ana = github/1, Bruno = github/2

    const result = await resolveAuthOrLink(store, {
      provider: "github",
      providerSubject: "1",
      providerId: "1",
      email: "ana@example.com",
      currentUserId: null,
      findUserByProvider: async (provider, providerId) => {
        const { rows } = await db.query(
          "select id from users where provider = $1 and provider_id = $2",
          [provider, providerId],
        );
        return rows.length > 0 ? { id: String(rows[0].id) } : null;
      },
      findUserByEmail: async (email) => {
        const { rows } = await db.query(
          "select id from users where email = $1",
          [email],
        );
        return rows.length > 0 ? { id: String(rows[0].id) } : null;
      },
    });

    expect(result.kind).toBe("signed_in");
    const signedIn = result as Extract<LinkResolution, { kind: "signed_in" }>;
    expect(signedIn.userId).toBe(ANA_ID);

    const identity = await store.findIdentityByProvider("github", "1");
    expect(identity).not.toBeNull();
    expect(identity!.userId).toBe(ANA_ID);
  });

  it("sem identidade e e-mail já registado em outra conta: conflict", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);

    const result = await resolveAuthOrLink(store, {
      provider: "gitlab",
      providerSubject: "gl-999",
      email: "ana@example.com",
      currentUserId: null,
      findUserByProvider: async () => null,
      findUserByEmail: async (email) => {
        const { rows } = await db.query(
          "select id from users where email = $1",
          [email],
        );
        return rows.length > 0 ? { id: String(rows[0].id) } : null;
      },
    });

    expect(result.kind).toBe("conflict");
    expect(
      (result as Extract<LinkResolution, { kind: "conflict" }>).reason,
    ).toBe("identity_owned_by_other_user");
  });

  it("identidade conhecida, sessão ativa de outro utilizador: conflict", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);
    await seedIdentity(db, ANA_ID, "github", "gh-123", "ana@example.com");

    const result = await resolveAuthOrLink(store, {
      provider: "github",
      providerSubject: "gh-123",
      email: "ana@example.com",
      currentUserId: BRUNO_ID, // Bruno tenta entrar com a conta da Ana
    });

    expect(result.kind).toBe("conflict");
    const conflict = result as Extract<LinkResolution, { kind: "conflict" }>;
    expect(conflict.reason).toBe("identity_owned_by_other_user");
  });

  it("identidade nova, sessão ativa: challenge_required", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);
    await seedIdentity(db, ANA_ID, "github", "gh-123", "ana@example.com");

    const result = await resolveAuthOrLink(store, {
      provider: "gitlab",
      providerSubject: "gl-456",
      email: "ana@example.com",
      currentUserId: ANA_ID, // Ana já autenticada quer ligar GitLab
    });

    expect(result.kind).toBe("challenge_required");
    const challenge = result as Extract<
      LinkResolution,
      { kind: "challenge_required" }
    >;
    expect(challenge.challengeId).toBeDefined();
    expect(challenge.targetEmail).toBe("ana@example.com");
  });

  it("identidade nova, sessão ativa, email de outra conta: conflict", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);
    await seedIdentity(db, ANA_ID, "github", "gh-123", "ana@example.com");
    await seedIdentity(db, BRUNO_ID, "gitlab", "gl-456", "ana@example.com");

    const result = await resolveAuthOrLink(store, {
      provider: "gitlab",
      providerSubject: "gl-456",
      email: "ana@example.com",
      currentUserId: ANA_ID, // Ana tenta ligar a identidade GitLab que já é de Bruno
    });

    expect(result.kind).toBe("conflict");
    const conflict = result as Extract<LinkResolution, { kind: "conflict" }>;
    expect(conflict.reason).toBe("identity_owned_by_other_user");
  });

  it("sem sessão ativa, identidade nova, sem email: signed_in (usuário anónimo)", async () => {
    const { store } = await makeStore();

    const result = await resolveAuthOrLink(store, {
      provider: "passkey",
      providerSubject: "pk-789",
      email: null,
      currentUserId: null,
    });

    expect(result.kind).toBe("signed_in");
    const signedIn = result as Extract<LinkResolution, { kind: "signed_in" }>;
    expect(signedIn.userId).toBeDefined();
  });
});

describe("completeLink", () => {
  it("desafio válido: linked", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);

    // Cria desafio manualmente (simula resolveAuthOrLink a devolver challenge_required)
    const crypto = await import("node:crypto");
    const tokenHash = crypto
      .createHash("sha256")
      .update("token-de-desafio")
      .digest("hex");
    const expiresAt = future(10);

    const desafio = await store.createLinkChallenge(
      ANA_ID,
      "gitlab",
      "gl-456",
      "ana@example.com",
      tokenHash,
      expiresAt,
    );

    const result = await completeLink(store, {
      challengeId: desafio.id,
      tokenHash,
    });

    expect(result.kind).toBe("linked");
    const linked = result as Extract<LinkResolution, { kind: "linked" }>;
    expect(linked.userId).toBe(ANA_ID);
    expect(linked.identityId).toBeDefined();

    // Desafio consumido
    const consumido = await store.findLinkChallenge(desafio.id, tokenHash);
    expect(consumido!.consumedAt).not.toBeNull();
  });

  it("desafio não existe: conflict challenge_invalid", async () => {
    const { store } = await makeStore();

    const result = await completeLink(store, {
      challengeId: "chal-inexistente",
      tokenHash: "abc",
    });

    expect(result.kind).toBe("conflict");
    const conflict = result as Extract<LinkResolution, { kind: "conflict" }>;
    expect(conflict.reason).toBe("challenge_invalid");
  });

  it("desafio já consumido: conflict challenge_already_consumed", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);

    const crypto = await import("node:crypto");
    const tokenHash = crypto
      .createHash("sha256")
      .update("token-consumido")
      .digest("hex");

    const desafio = await store.createLinkChallenge(
      ANA_ID,
      "gitlab",
      "gl-456",
      "ana@example.com",
      tokenHash,
      future(10),
    );
    await store.consumeLinkChallenge(desafio.id);

    const result = await completeLink(store, {
      challengeId: desafio.id,
      tokenHash,
    });

    expect(result.kind).toBe("conflict");
    const conflict = result as Extract<LinkResolution, { kind: "conflict" }>;
    expect(conflict.reason).toBe("challenge_already_consumed");
  });

  it("desafio expirado: conflict challenge_expired", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);

    const crypto = await import("node:crypto");
    const tokenHash = crypto
      .createHash("sha256")
      .update("token-expirado")
      .digest("hex");

    const desafio = await store.createLinkChallenge(
      ANA_ID,
      "gitlab",
      "gl-456",
      "ana@example.com",
      tokenHash,
      new Date(Date.now() - 60_000).toISOString(), // expirado há 1 minuto
    );

    const result = await completeLink(store, {
      challengeId: desafio.id,
      tokenHash,
    });

    expect(result.kind).toBe("conflict");
    const conflict = result as Extract<LinkResolution, { kind: "conflict" }>;
    expect(conflict.reason).toBe("challenge_expired");
  });

  it("identidade do desafio já pertence a outro utilizador: conflict", async () => {
    const { db, store } = await makeStore();
    await seedUsers(db);
    await seedIdentity(db, BRUNO_ID, "gitlab", "gl-456", "bruno@example.com");

    const crypto = await import("node:crypto");
    const tokenHash = crypto
      .createHash("sha256")
      .update("token-conflito")
      .digest("hex");

    const desafio = await store.createLinkChallenge(
      ANA_ID,
      "gitlab",
      "gl-456",
      "ana@example.com",
      tokenHash,
      future(10),
    );

    const result = await completeLink(store, {
      challengeId: desafio.id,
      tokenHash,
    });

    expect(result.kind).toBe("conflict");
    const conflict = result as Extract<LinkResolution, { kind: "conflict" }>;
    expect(conflict.reason).toBe("identity_owned_by_other_user");
  });
});
