import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { MemoryDialect } from "@/lib/db/memory";
import { migrate } from "@/lib/db/migrate";
import { resetMessagesStore } from "@/lib/messages";

vi.mock("@/lib/auth", () => ({
  currentUser: vi.fn(),
  authEnabled: () => true,
}));

vi.mock("@/lib/db/postgres", () => ({
  getPostgresDialect: vi.fn(),
}));

import {
  GET as mensagensGET,
  POST as mensagensPOST,
} from "@/app/api/mensagens/route";
import * as conversaModule from "@/app/api/mensagens/[conversaId]/route";

type ConversaHandler = (
  req: NextRequest,
  ctx: { params: Promise<{ conversaId: string }> },
) => Promise<NextResponse>;

const conversaGET = conversaModule.GET as ConversaHandler;
const conversaPOST = conversaModule.POST as ConversaHandler;
const conversaDELETE = conversaModule.DELETE as ConversaHandler;

import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";

const mockedCurrentUser = vi.mocked(currentUser);
const mockedGetPostgresDialect = vi.mocked(getPostgresDialect);

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";

function req(
  url: string,
  options?: { method?: "GET" | "POST" | "DELETE"; body?: unknown },
): NextRequest {
  const headers = new Headers();
  if (options?.body !== undefined)
    headers.set("content-type", "application/json");
  return new NextRequest(url, {
    method: options?.method ?? (options?.body !== undefined ? "POST" : "GET"),
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

function context(conversaId: string) {
  return {
    params: Promise.resolve({ conversaId }) as Promise<{
      conversaId: string;
    }>,
  };
}

let db: MemoryDialect;

beforeEach(async () => {
  vi.resetAllMocks();
  db = new MemoryDialect();
  await migrate(db);
  await db.query(
    `insert into users (id, handle, display_name, email) values ($1, $2, $3, $4)`,
    [USER_A, "ana", "Ana", "ana@exemplo.pt"],
  );
  await db.query(
    `insert into users (id, handle, display_name, email) values ($1, $2, $3, $4)`,
    [USER_B, "ben", "Ben", "ben@exemplo.pt"],
  );
  mockedGetPostgresDialect.mockResolvedValue(db);
  resetMessagesStore();
});

afterEach(async () => {
  await db.close();
});

describe("POST /api/mensagens — criar conversa", () => {
  it("devolve 401 sem sessao", async () => {
    mockedCurrentUser.mockResolvedValue(null);
    const res = await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: { otherUserId: USER_B },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("devolve 400 sem otherUserId", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const res = await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: {},
      }),
    );
    expect(res.status).toBe(400);
  });

  it("devolve 400 para o proprio utilizador", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const res = await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: { otherUserId: USER_A },
      }),
    );
    expect(res.status).toBe(400);
  });

  it("devolve 404 se o outro utilizador nao existe", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const res = await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: { otherUserId: "00000000-0000-4000-8000-000000000000" },
      }),
    );
    expect(res.status).toBe(404);
  });

  it("cria conversa com sucesso e devolve 201", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const res = await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: { otherUserId: USER_B },
      }),
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.conversationId).toBeDefined();
    expect(json.otherParticipant.id).toBe(USER_B);
  });
});

describe("GET /api/mensagens — listar conversas", () => {
  it("devolve 401 sem sessao", async () => {
    mockedCurrentUser.mockResolvedValue(null);
    const res = await mensagensGET(req("http://localhost/api/mensagens"));
    expect(res.status).toBe(401);
  });

  it("devolve lista vazia sem conversas", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const res = await mensagensGET(req("http://localhost/api/mensagens"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.conversations).toEqual([]);
  });

  it("devolve conversas do utilizador", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: { otherUserId: USER_B },
      }),
    );
    const res = await mensagensGET(req("http://localhost/api/mensagens"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.conversations).toHaveLength(1);
    expect(json.conversations[0].otherParticipantId).toBe(USER_B);
  });
});

describe("GET /api/mensagens/[conversaId] — listar mensagens", () => {
  it("devolve 401 sem sessao", async () => {
    mockedCurrentUser.mockResolvedValue(null);
    const res = await conversaGET(
      req("http://localhost/api/mensagens/x"),
      context("conversa-1"),
    );
    expect(res.status).toBe(401);
  });

  it("devolve lista vazia para conversa inexistente", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const res = await conversaGET(
      req("http://localhost/api/mensagens/nao-existe"),
      context("nao-existe"),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.messages).toEqual([]);
  });

  it("devolve mensagens da conversa", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const createRes = await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: { otherUserId: USER_B },
      }),
    );
    const convId = (await createRes.json()).conversationId;

    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    await conversaPOST(
      req(`http://localhost/api/mensagens/${convId}`, {
        method: "POST",
        body: { body: "Ola, tudo bem?" },
      }),
      context(convId),
    );

    const res = await conversaGET(
      req(`http://localhost/api/mensagens/${convId}`),
      context(convId),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.messages).toHaveLength(1);
    expect(json.messages[0].body).toBe("Ola, tudo bem?");
    expect(json.messages[0].senderId).toBe(USER_A);
  });
});

describe("POST /api/mensagens/[conversaId] — enviar mensagem", () => {
  it("devolve 401 sem sessao", async () => {
    mockedCurrentUser.mockResolvedValue(null);
    const res = await conversaPOST(
      req("http://localhost/api/mensagens/x", {
        method: "POST",
        body: { body: "Ola" },
      }),
      context("conversa-1"),
    );
    expect(res.status).toBe(401);
  });

  it("devolve 400 com corpo vazio", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const res = await conversaPOST(
      req("http://localhost/api/mensagens/x", {
        method: "POST",
        body: { body: "" },
      }),
      context("conversa-1"),
    );
    expect(res.status).toBe(400);
  });

  it("envia mensagem com sucesso", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const createRes = await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: { otherUserId: USER_B },
      }),
    );
    const convId = (await createRes.json()).conversationId;

    const res = await conversaPOST(
      req(`http://localhost/api/mensagens/${convId}`, {
        method: "POST",
        body: { body: "Ola, tudo bem?" },
      }),
      context(convId),
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.message.body).toBe("Ola, tudo bem?");
    expect(json.message.senderId).toBe(USER_A);
  });
});

describe("DELETE /api/mensagens/[conversaId] — marcar como lida", () => {
  it("devolve 200 ao marcar como lida", async () => {
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const createRes = await mensagensPOST(
      req("http://localhost/api/mensagens", {
        method: "POST",
        body: { otherUserId: USER_B },
      }),
    );
    const convId = (await createRes.json()).conversationId;

    // USER_B envia uma mensagem (nao lida para USER_A)
    mockedCurrentUser.mockResolvedValue({ id: USER_B } as never);
    await conversaPOST(
      req(`http://localhost/api/mensagens/${convId}`, {
        method: "POST",
        body: { body: "Mensagem para Alice" },
      }),
      context(convId),
    );

    // USER_A marca como lida
    mockedCurrentUser.mockResolvedValue({ id: USER_A } as never);
    const res = await conversaDELETE(
      req(`http://localhost/api/mensagens/${convId}`, {
        method: "DELETE",
      }),
      context(convId),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });
});
