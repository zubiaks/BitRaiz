import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import * as postgresModule from "@/lib/db/postgres";
import { POST as requestOtp } from "@/app/api/auth/otp/route";
import { POST as verifyOtp } from "@/app/api/auth/otp/verify/route";
import { resetEmailStoresForTests } from "@/lib/auth/email-store";
import { resetAuthStore } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/auth/tokens";
import { resetAuditStoreForTests } from "@/lib/admin/audit";
import { emailConfig, sendOtpEmail } from "@/lib/email";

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

const send = vi.mocked(sendOtpEmail);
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

describe("api auth otp", () => {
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

  it("envia um código e responde 202 com mensagem neutra", async () => {
    const response = await requestOtp(
      request(
        "http://localhost/api/auth/otp",
        { email: "Ana@Exemplo.pt" },
        { "x-forwarded-for": "203.0.113.9" },
      ),
    );

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({
      ok: true,
      message:
        "Se este endereço puder receber correio, enviámos um código de acesso.",
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].to).toBe("ana@exemplo.pt");
    expect(send.mock.calls[0][0].code).toMatch(/^\d{6}$/);
  });

  it("valida o e-mail antes de contar o rate limit", async () => {
    const response = await requestOtp(
      request("http://localhost/api/auth/otp", { email: "nao-e-email" }),
    );

    expect(response.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("limita por e-mail e devolve 429 com Retry-After", async () => {
    const headers = { "x-forwarded-for": "203.0.113.10" };

    for (let index = 0; index < 3; index += 1) {
      const response = await requestOtp(
        request(
          "http://localhost/api/auth/otp",
          { email: "limite@exemplo.pt" },
          headers,
        ),
      );
      expect(response.status).toBe(202);
    }

    const blocked = await requestOtp(
      request(
        "http://localhost/api/auth/otp",
        { email: "limite@exemplo.pt" },
        headers,
      ),
    );

    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toBe("900");
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("consome o código uma vez e cria uma sessão com cookie", async () => {
    const first = await requestOtp(
      request(
        "http://localhost/api/auth/otp",
        { email: "nova@exemplo.pt" },
        { "x-forwarded-for": "203.0.113.11" },
      ),
    );
    expect(first.status).toBe(202);

    const code = send.mock.calls[0][0].code;

    const verify = await verifyOtp(
      request("http://localhost/api/auth/otp/verify", {
        email: "nova@exemplo.pt",
        code,
        returnTo: "/perfil",
      }),
    );

    expect(verify.status).toBe(200);
    expect(await verify.json()).toEqual({ ok: true, redirect: "/perfil" });
    expect(verify.cookies.get(SESSION_COOKIE)?.value).toBeTruthy();

    const replay = await verifyOtp(
      request("http://localhost/api/auth/otp/verify", {
        email: "nova@exemplo.pt",
        code,
        returnTo: "/perfil",
      }),
    );

    expect(replay.status).toBe(400);
    expect((await replay.json()).error).toBe("invalido");
  });

  it("bloqueia o código após muitas tentativas erradas", async () => {
    await requestOtp(
      request(
        "http://localhost/api/auth/otp",
        { email: "tentativas@exemplo.pt" },
        { "x-forwarded-for": "203.0.113.13" },
      ),
    );

    const code = send.mock.calls[0][0].code;
    const wrong = String((Number(code[0]) + 1) % 10) + code.slice(1);

    for (let index = 0; index < 6; index += 1) {
      const response = await verifyOtp(
        request("http://localhost/api/auth/otp/verify", {
          email: "tentativas@exemplo.pt",
          code: wrong,
        }),
      );
      expect(response.status).toBe(400);
    }

    const correct = await verifyOtp(
      request("http://localhost/api/auth/otp/verify", {
        email: "tentativas@exemplo.pt",
        code,
      }),
    );

    expect(correct.status).toBe(400);
    expect((await correct.json()).error).toBe("invalido");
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

    await requestOtp(
      request(
        "http://localhost/api/auth/otp",
        { email: "jota@exemplo.pt" },
        { "x-forwarded-for": "203.0.113.12" },
      ),
    );

    const code = send.mock.calls[0][0].code;
    const verify = await verifyOtp(
      request("http://localhost/api/auth/otp/verify", {
        email: "jota@exemplo.pt",
        code,
      }),
    );

    expect(verify.status).toBe(409);
    expect(await verify.json()).toEqual({ ok: false, error: "email_em_uso" });
  });
});
