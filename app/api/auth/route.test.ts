import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import {
  GET as sessionsGET,
  DELETE as sessionsDELETE,
} from "@/app/api/auth/sessions/route";
import { POST as sairPOST } from "@/app/api/auth/sair/route";
import { POST as apagarPOST } from "@/app/api/auth/apagar/route";
import { getAuditStore, resetAuditStoreForTests } from "@/lib/admin/audit";
import { hashSessionToken } from "@/lib/auth/tokens";
import { resetEmailStoresForTests } from "@/lib/auth/email-store";
import { POST as linkChallengePOST } from "@/app/api/auth/link/challenge/route";
import { POST as linkCompletePOST } from "@/app/api/auth/link/complete/route";
import { GET as linkChallengeGET } from "@/app/api/auth/link/challenge/[id]/route";
import * as postgresModule from "@/lib/db/postgres";
import { SESSION_COOKIE } from "@/lib/auth/tokens";
import { resetAuthStore } from "@/lib/auth";
import { sendOtpEmail, emailConfig } from "@/lib/email";

vi.mock("@/lib/email", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/email")>();
  return {
    ...actual,
    emailConfig: vi.fn(() => ({
      apiKey: "test-key",
      from: "BitRaiz <no-reply@exemplo.pt>",
    })),
    sendOtpEmail: vi.fn(),
  };
});

const sendOtp = vi.mocked(sendOtpEmail);
const emailCfg = vi.mocked(emailConfig);

const USER_ID = "11111111-1111-4111-8111-111111111111";
const SESSION_TOKEN = "sessao-teste-valida-123";

/** Simula a cookie jar que `cookies()` do next/headers devolve numa requisição. */
const jar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name)! } : undefined,
    set: (name: string, value: string, options?: { maxAge?: number }) => {
      jar.set(name, value);
      void options;
    },
    delete: (name: string) => {
      jar.delete(name);
    },
    has: (name: string) => jar.has(name),
  }),
}));

function req(
  url: string,
  options?: { method?: "GET" | "POST"; body?: unknown },
): NextRequest {
  const headers = new Headers();
  if (options?.body !== undefined)
    headers.set("content-type", "application/json");
  if (jar.has(SESSION_COOKIE)) {
    headers.set("cookie", `${SESSION_COOKIE}=${jar.get(SESSION_COOKIE)}`);
  }
  return new NextRequest(url, {
    method: options?.method ?? (options?.body !== undefined ? "POST" : "GET"),
    headers,
    body:
      options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

/** Autentica o jar com a sessão de teste. */
function authed() {
  jar.set("bitraiz_sessao", SESSION_TOKEN);
}

/** Substitui a sessão atual por uma válida mas antiga (mais de 15 min). */
async function authedStale(db: MemoryDialect) {
  const staleToken = "sessao-antiga-teste";
  const staleHash = hashSessionToken(staleToken);
  await db.query(
    `insert into auth_sessions
       (id, user_id, identity_id, token_hash, auth_method, ip_hash, user_agent_hash,
        created_at, authenticated_at, expires_at)
     values ($1, $2, null, $3, 'github', null, null, $4, $5, $6)`,
    [
      `sess-${staleHash.slice(0, 8)}`,
      USER_ID,
      staleHash,
      new Date().toISOString(),
      new Date(Date.now() - 20 * 60 * 1000).toISOString(),
      new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    ],
  );
  jar.set(SESSION_COOKIE, staleToken);
}

async function setupMemoryDb(): Promise<MemoryDialect> {
  const db = new MemoryDialect();
  await migrate(db);

  await db.query(
    `insert into users (id, handle, display_name, email) values ($1, $2, $3, $4)`,
    [USER_ID, "ana", "Ana Teste", "ana@exemplo.pt"],
  );

  const tokenHash = hashSessionToken(SESSION_TOKEN);
  const sessionId = `sess-${tokenHash.slice(0, 8)}`;
  const now = new Date().toISOString();
  await db.query(
    `insert into auth_sessions
       (id, user_id, identity_id, token_hash, auth_method, ip_hash, user_agent_hash,
        created_at, authenticated_at, expires_at)
     values ($1, $2, null, $3, 'github', null, null, $4, $5, $6)`,
    [
      sessionId,
      USER_ID,
      tokenHash,
      now,
      now,
      new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    ],
  );

  return db;
}

function mockDb(db: MemoryDialect) {
  vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);
}

describe("app/api/auth/sessions", () => {
  const originalDbUrl = process.env.COMMUNITY_DATABASE_URL;

  beforeEach(() => {
    vi.restoreAllMocks();
    resetAuthStore();
    process.env.COMMUNITY_DATABASE_URL = "postgres://local-test/bitraiz";
    jar.clear();
  });

  afterEach(() => {
    jar.clear();
    if (originalDbUrl === undefined) {
      delete process.env.COMMUNITY_DATABASE_URL;
    } else {
      process.env.COMMUNITY_DATABASE_URL = originalDbUrl;
    }
  });

  it("devolve 503 quando COMMUNITY_DATABASE_URL não está definida", async () => {
    delete process.env.COMMUNITY_DATABASE_URL;
    const res = await sessionsGET();
    expect(res.status).toBe(503);
  });

  it("devolve 401 sem sessão válida", async () => {
    const db = await setupMemoryDb();
    mockDb(db);

    const res = await sessionsGET();
    expect(res.status).toBe(401);
  });

  it("lista a sessão atual marcada como isCurrent e nunca devolve o token", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await sessionsGET();
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.sessions).toHaveLength(1);
    expect(json.sessions[0].isCurrent).toBe(true);
    expect(json.sessions[0].authMethod).toBe("github");
    expect(json.sessions[0].tokenHash).toBeUndefined();
    expect(json.sessions[0].id).toMatch(/^sess-/);
  });

  it("DELETE revoga a sessão atual e o utilizador fica deslogado", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const list = await (await sessionsGET()).json();
    const currentId = list.sessions[0].id;

    const res = await sessionsDELETE(
      req(`http://localhost/api/auth/sessions?id=${currentId}`),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).revoked).toBe(true);

    // Sem a sessão atual, a GET devolve 401 (está deslogado).
    const after = await sessionsGET();
    expect(after.status).toBe(401);
  });

  it("DELETE devolve 400 sem id", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await sessionsDELETE(req("http://localhost/api/auth/sessions"));
    expect(res.status).toBe(400);
  });

  it("DELETE devolve 404 para id inexistente", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await sessionsDELETE(
      req("http://localhost/api/auth/sessions?id=nao-existe"),
    );
    expect(res.status).toBe(404);
  });

  it("DELETE registra session.revoked com o id da sessão", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    resetAuditStoreForTests();
    authed();

    const list = await (await sessionsGET()).json();
    const currentId = list.sessions[0].id;

    const res = await sessionsDELETE(
      req(`http://localhost/api/auth/sessions?id=${currentId}`),
    );
    expect(res.status).toBe(200);

    const events = await (
      await getAuditStore()
    ).list({
      action: "session.revoked",
    });
    expect(events).toHaveLength(1);
    expect(events[0].targetId).toBe(currentId);
    expect(events[0].actorId).toBe(USER_ID);
  });

  it("DELETE ?all=1 revoga tudo e regista session.revoked_all", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    resetAuditStoreForTests();
    authed();

    const res = await sessionsDELETE(
      req("http://localhost/api/auth/sessions?all=1"),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).count).toBe(1);

    const events = await (
      await getAuditStore()
    ).list({
      action: "session.revoked_all",
    });
    expect(events).toHaveLength(1);
    expect(events[0].metadata.count).toBe(1);
  });

  it("DELETE ?all=1 recusa sessão antiga com reauth_required", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    await authedStale(db);

    const res = await sessionsDELETE(
      req("http://localhost/api/auth/sessions?all=1"),
    );
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("reauth_required");

    const { rows } = await db.query(
      `select id from auth_sessions where user_id = $1`,
      [USER_ID],
    );
    expect(rows).toHaveLength(2);
  });

  it("POST /apagar redige para /perfil?erro=reauth com sessão antiga e não apaga", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    await authedStale(db);
    resetAuditStoreForTests();

    const form = new FormData();
    form.set("handle", "ana");

    const res = await apagarPOST(
      new NextRequest("http://localhost/api/auth/apagar", {
        method: "POST",
        body: form,
        headers: {
          cookie: `${SESSION_COOKIE}=${jar.get(SESSION_COOKIE)}`,
        },
      }),
    );
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("/perfil?erro=reauth");

    const { rows } = await db.query(`select id from users where id = $1`, [
      USER_ID,
    ]);
    expect(rows).toHaveLength(1);

    const events = await (
      await getAuditStore()
    ).list({
      action: "account.erased",
    });
    expect(events).toHaveLength(0);
  });

  it("POST /sair regista session.revoked", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    resetAuditStoreForTests();
    authed();

    const { rows } = await db.query(
      `select id from auth_sessions where token_hash = $1`,
      [hashSessionToken(SESSION_TOKEN)],
    );
    const sessionId = String(rows[0].id);

    const res = await sairPOST(
      new NextRequest("http://localhost/api/auth/sair", {
        method: "POST",
        headers: { cookie: `${SESSION_COOKIE}=${SESSION_TOKEN}` },
      }),
    );
    expect(res.status).toBe(303);

    const events = await (
      await getAuditStore()
    ).list({
      action: "session.revoked",
    });
    expect(events).toHaveLength(1);
    expect(events[0].targetId).toBe(sessionId);
  });

  it("POST /apagar regista account.erased com contagens e sem PII", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    resetAuditStoreForTests();
    authed();

    const form = new FormData();
    form.set("handle", "ana");

    const res = await apagarPOST(
      new NextRequest("http://localhost/api/auth/apagar", {
        method: "POST",
        body: form,
        headers: {
          cookie: `${SESSION_COOKIE}=${jar.get(SESSION_COOKIE)}`,
        },
      }),
    );
    expect(res.status).toBe(303);

    const events = await (
      await getAuditStore()
    ).list({
      action: "account.erased",
    });
    expect(events).toHaveLength(1);
    expect(events[0].targetType).toBe("account");
    expect(events[0].targetId).toBe(USER_ID);
    expect(events[0].metadata.authSessionsRevoked).toBe(1);
    expect(Object.keys(events[0].metadata).sort()).toEqual([
      "authSessionsRevoked",
      "contributionsAnonymised",
      "identitiesDeleted",
      "mediaFilesDeleted",
      "mediaUploadsDeleted",
      "repliesAnonymised",
      "threadsAnonymised",
    ]);
    expect(events[0].metadata.mediaFilesDeleted).toBe(0);
    expect(events[0].metadata.mediaUploadsDeleted).toBe(0);
    expect(JSON.stringify(events[0].metadata)).not.toContain("ana@exemplo.pt");
  });
});

describe("app/api/auth/link", () => {
  const originalDbUrl = process.env.COMMUNITY_DATABASE_URL;

  beforeEach(() => {
    vi.restoreAllMocks();
    resetAuthStore();
    resetEmailStoresForTests();
    process.env.COMMUNITY_DATABASE_URL = "postgres://local-test/bitraiz";
    jar.clear();
    emailCfg.mockReturnValue({
      apiKey: "test-key",
      from: "BitRaiz <no-reply@exemplo.pt>",
    });
    sendOtp.mockResolvedValue({ ok: true, id: "send-otp-test" });
  });

  afterEach(() => {
    jar.clear();
    if (originalDbUrl === undefined) {
      delete process.env.COMMUNITY_DATABASE_URL;
    } else {
      process.env.COMMUNITY_DATABASE_URL = originalDbUrl;
    }
  });

  it("POST /link/challenge devolve 401 sem sessão", async () => {
    const db = await setupMemoryDb();
    mockDb(db);

    const res = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: { provider: "github", providerSubject: "999" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("POST /link/challenge devolve 400 sem providerSubject", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: { provider: "github" },
      }),
    );
    expect(res.status).toBe(400);
  });

  it("POST /link/challenge devolve 400 para provedor inválido", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: { provider: "facebook", providerSubject: "1" },
      }),
    );
    expect(res.status).toBe(400);
  });

  it("POST /link/challenge devolve um desafio para identidade nova ligada a sessão", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: {
          provider: "github",
          providerSubject: "8888",
          email: "new@example.com",
        },
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    // Identidade nova → desafio (não liga-se sozinha), e o token fica em cookie httpOnly.
    expect(json.challengeId).toBeTruthy();
    expect(json.targetEmail).toBe("new@example.com");
    expect(res.cookies.get("bitraiz_desafio_token")).toBeDefined();
  });

  it("POST /link/complete devolve 401 sem sessão", async () => {
    const db = await setupMemoryDb();
    mockDb(db);

    const res = await linkCompletePOST(
      req("http://localhost/api/auth/link/complete", {
        method: "POST",
        body: { challengeId: "x", token: "y" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("POST /link/complete devolve 400 sem challengeId/token", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await linkCompletePOST(
      req("http://localhost/api/auth/link/complete", {
        method: "POST",
        body: {},
      }),
    );
    expect(res.status).toBe(400);
  });

  it("GET /link/challenge/[id] devolve 400 sem token de desafio", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await linkChallengeGET(
      req("http://localhost/api/auth/link/challenge/abc"),
      { params: Promise.resolve({ id: "abc" }) },
    );
    expect(res.status).toBe(400);
  });

  it("POST /link/challenge recusa sessão antiga com 403 reauth_required", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    await authedStale(db);

    const res = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: { provider: "github", providerSubject: "999" },
      }),
    );
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("reauth_required");
  });

  it("POST /link/challenge cria desafio com OTP para provedor de e-mail", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: {
          provider: "email_password",
          providerSubject: "nova@exemplo.pt",
          email: "nova@exemplo.pt",
        },
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.challengeId).toBeTruthy();
    expect(json.requiresOtp).toBe(true);
    expect(sendOtp).toHaveBeenCalledTimes(1);
    expect(sendOtp.mock.calls[0][0].to).toBe("nova@exemplo.pt");
    expect(sendOtp.mock.calls[0][0].code).toMatch(/^\d{6}$/);
  });

  it("POST /link/challenge recusa provedor de e-mail sem e-mail", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const res = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: { provider: "email_password", providerSubject: "x" },
      }),
    );
    expect(res.status).toBe(400);
  });

  it("POST /link/complete exige otpCode para desafio de e-mail", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();

    const challengeRes = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: {
          provider: "email_password",
          providerSubject: "nova@exemplo.pt",
          email: "nova@exemplo.pt",
        },
      }),
    );
    expect(challengeRes.status).toBe(200);
    const { challengeId } = await challengeRes.json();
    const challengeToken = challengeRes.cookies.get(
      "bitraiz_desafio_token",
    )?.value;
    if (challengeToken) jar.set("bitraiz_desafio_token", challengeToken);

    const res = await linkCompletePOST(
      req("http://localhost/api/auth/link/complete", {
        method: "POST",
        body: { challengeId },
      }),
    );
    expect(res.status).toBe(409);
  });

  it("POST /link/complete conclui ligação de e-mail com OTP válido", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();
    resetEmailStoresForTests();

    const challengeRes = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: {
          provider: "email_password",
          providerSubject: "nova@exemplo.pt",
          email: "nova@exemplo.pt",
        },
      }),
    );
    expect(challengeRes.status).toBe(200);
    const { challengeId } = await challengeRes.json();
    const challengeToken = challengeRes.cookies.get(
      "bitraiz_desafio_token",
    )?.value;
    if (challengeToken) jar.set("bitraiz_desafio_token", challengeToken);

    const otpCode = sendOtp.mock.calls[0][0].code;

    const res = await linkCompletePOST(
      req("http://localhost/api/auth/link/complete", {
        method: "POST",
        body: { challengeId, otpCode },
      }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).linked).toBe(true);
  });

  it("POST /link/complete regista identity.linked e link.challenge_completed em auditoria", async () => {
    const db = await setupMemoryDb();
    mockDb(db);
    authed();
    resetEmailStoresForTests();
    resetAuditStoreForTests();

    const challengeRes = await linkChallengePOST(
      req("http://localhost/api/auth/link/challenge", {
        method: "POST",
        body: {
          provider: "email_password",
          providerSubject: "nova@exemplo.pt",
          email: "nova@exemplo.pt",
        },
      }),
    );
    expect(challengeRes.status).toBe(200);
    const { challengeId } = await challengeRes.json();
    const challengeToken = challengeRes.cookies.get(
      "bitraiz_desafio_token",
    )?.value;
    if (challengeToken) jar.set("bitraiz_desafio_token", challengeToken);

    const otpCode = sendOtp.mock.calls[0][0].code;
    await linkCompletePOST(
      req("http://localhost/api/auth/link/complete", {
        method: "POST",
        body: { challengeId, otpCode },
      }),
    );

    const events = await (
      await getAuditStore()
    ).list({
      actorId: USER_ID,
    });
    const actions = events.map((e) => e.action);
    expect(actions).toContain("link.challenge_created");
    expect(actions).toContain("link.challenge_completed");
    expect(actions).toContain("identity.linked");
  });
});
