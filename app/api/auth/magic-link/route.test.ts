import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import * as postgresModule from "@/lib/db/postgres";
import { POST as requestMagicLink } from "@/app/api/auth/magic-link/route";
import { POST as verifyMagicLink } from "@/app/api/auth/magic-link/verify/route";
import { resetEmailStoresForTests } from "@/lib/auth/email-store";
import { resetAuthStore } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/auth/tokens";
import { resetAuditStoreForTests } from "@/lib/admin/audit";
import { emailConfig, sendMagicLinkEmail } from "@/lib/email";

vi.mock("@/lib/email", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/email")>();
  return {
    ...actual,
    emailConfig: vi.fn(() => ({
      apiKey: "test-key",
      from: "BitRaiz <no-reply@exemplo.pt>",
    })),
    sendMagicLinkEmail: vi.fn(),
  };
});

const send = vi.mocked(sendMagicLinkEmail);
const config = vi.mocked(emailConfig);

function request(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

async function memoryDb(): Promise<MemoryDialect> {
  const db = new MemoryDialect();
  await migrate(db);
  return db;
}

describe("api auth magic-link", () => {
  const original = {
    database: process.env.COMMUNITY_DATABASE_URL,
    site: process.env.NEXT_PUBLIC_SITE_URL,
    resend: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM,
  };

  beforeEach(async () => {
    vi.restoreAllMocks();
    resetEmailStoresForTests();
    resetAuthStore();
    resetAuditStoreForTests();
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(
      await memoryDb(),
    );
    process.env.COMMUNITY_DATABASE_URL = "postgres://local-test/bitraiz";
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    process.env.RESEND_API_KEY = "test-key";
    process.env.EMAIL_FROM = "BitRaiz <no-reply@exemplo.pt>";
    config.mockReturnValue({
      apiKey: "test-key",
      from: "BitRaiz <no-reply@exemplo.pt>",
    });
    send.mockResolvedValue({ ok: true, id: "send-test" });
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("envia um link e responde 202 com mensagem neutra", async () => {
    const response = await requestMagicLink(
      request(
        "http://localhost/api/auth/magic-link",
        { email: "Ana@Exemplo.pt" },
        { "x-forwarded-for": "203.0.113.9" },
      ),
    );

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({
      ok: true,
      message:
        "Se este endereço puder receber correio, enviámos um link de acesso.",
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].to).toBe("ana@exemplo.pt");
    expect(send.mock.calls[0][0].url).toContain("/entrar?token=");
  });

  it("valida o e-mail antes de contar o rate limit", async () => {
    const response = await requestMagicLink(
      request("http://localhost/api/auth/magic-link", { email: "nao-e-email" }),
    );

    expect(response.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("limita por e-mail e devolve 429 com Retry-After", async () => {
    const headers = { "x-forwarded-for": "203.0.113.10" };

    for (let index = 0; index < 3; index += 1) {
      const response = await requestMagicLink(
        request(
          "http://localhost/api/auth/magic-link",
          { email: "limite@exemplo.pt" },
          headers,
        ),
      );
      expect(response.status).toBe(202);
    }

    const blocked = await requestMagicLink(
      request(
        "http://localhost/api/auth/magic-link",
        { email: "limite@exemplo.pt" },
        headers,
      ),
    );

    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toBe("900");
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("consome o link uma vez e cria uma sessão com cookie", async () => {
    const first = await requestMagicLink(
      request(
        "http://localhost/api/auth/magic-link",
        { email: "nova@exemplo.pt" },
        { "x-forwarded-for": "203.0.113.11" },
      ),
    );
    expect(first.status).toBe(202);

    const token = new URL(send.mock.calls[0][0].url).searchParams.get("token");
    expect(token).toBeTruthy();

    const verify = await verifyMagicLink(
      request("http://localhost/api/auth/magic-link/verify", {
        token,
        returnTo: "/perfil",
      }),
    );

    expect(verify.status).toBe(200);
    expect(await verify.json()).toEqual({ ok: true, redirect: "/perfil" });
    expect(verify.cookies.get(SESSION_COOKIE)?.value).toBeTruthy();

    const replay = await verifyMagicLink(
      request("http://localhost/api/auth/magic-link/verify", {
        token,
        returnTo: "/perfil",
      }),
    );

    expect(replay.status).toBe(400);
    expect((await replay.json()).error).toBe("invalido");
  });

  it("recusa um e-mail já associado e devolve 409", async () => {
    const db = await memoryDb();
    vi.spyOn(postgresModule, "getPostgresDialect").mockResolvedValue(db);
    resetEmailStoresForTests();
    resetAuthStore();
    resetAuditStoreForTests();

    await db.query(
      `insert into users (id, handle, display_name, email)
       values ($1, 'jota', 'Jota', 'jota@exemplo.pt')`,
      ["00000000-0000-4000-8000-000000000001"],
    );

    await requestMagicLink(
      request(
        "http://localhost/api/auth/magic-link",
        { email: "jota@exemplo.pt" },
        { "x-forwarded-for": "203.0.113.12" },
      ),
    );

    const token = new URL(send.mock.calls[0][0].url).searchParams.get("token");
    const verify = await verifyMagicLink(
      request("http://localhost/api/auth/magic-link/verify", {
        token,
        returnTo: "/perfil",
      }),
    );

    expect(verify.status).toBe(409);
    expect(await verify.json()).toEqual({ ok: false, error: "email_em_uso" });
  });
});
