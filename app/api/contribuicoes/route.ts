import type { NextRequest } from "next/server";
import {
  CONTRIBUTION_TYPES,
  CONTRIBUTION_STATUSES,
  normalise,
  type StoredContribution,
} from "@/lib/contributions";
import { addContribution, hasDatabase } from "@/lib/community";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Recebe uma contribuição e guarda-a.
 *
 * Duas realidades, uma rota:
 * - **com** `COMMUNITY_DATABASE_URL`: guarda em Postgres, em qualquer
 *   ambiente. `persisted: true` quer dizer que ficou guardada.
 * - **sem** base de dados: em desenvolvimento escreve em
 *   `content/contribuicoes.json`; num ambiente serverless o sistema de
 *   ficheiros é só de leitura e a escrita não persiste entre invocações, por
 *   isso responde `persisted: false` e pede para enviar também por e-mail.
 *
 * A rota não sabe qual é o caso — pergunta à camada de dados. Ver
 * docs/COMUNIDADE.md.
 */

const MAX_BODY = 4000;
const MAX_TITLE = 120;

/** Um pedido por minuto por IP — memória do processo, não é à prova de tudo. */
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 3;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT;
}

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "desconhecido";
}

function slugId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);

  if (rateLimited(ip)) {
    return Response.json(
      {
        ok: false,
        error: "Demasiados envios. Tenta novamente dentro de um minuto.",
      },
      { status: 429 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Pedido inválido." },
      { status: 400 },
    );
  }

  const data = payload as Record<string, unknown>;

  const type = data.type;
  if (
    !CONTRIBUTION_TYPES.includes(type as (typeof CONTRIBUTION_TYPES)[number])
  ) {
    return Response.json(
      { ok: false, error: "Escolhe um tipo de contribuição válido." },
      { status: 400 },
    );
  }

  const title = typeof data.title === "string" ? data.title.trim() : "";
  const body = typeof data.body === "string" ? data.body.trim() : "";

  if (title.length < 5 || title.length > MAX_TITLE) {
    return Response.json(
      {
        ok: false,
        error: `O título tem de ter entre 5 e ${MAX_TITLE} caracteres.`,
      },
      { status: 400 },
    );
  }

  if (body.length < 20 || body.length > MAX_BODY) {
    return Response.json(
      {
        ok: false,
        error: `A descrição tem de ter entre 20 e ${MAX_BODY} caracteres.`,
      },
      { status: 400 },
    );
  }

  const email = typeof data.email === "string" ? data.email.trim() : "";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json(
      { ok: false, error: "E-mail inválido." },
      { status: 400 },
    );
  }
  const honeypot = typeof data.website === "string" ? data.website : "";
  if (honeypot) {
    // Bot: responde 200 sem guardar nada, para não dar sinal.
    return Response.json({ ok: true, persisted: false });
  }

  const entry = normalise({
    id: slugId(),
    type,
    status: CONTRIBUTION_STATUSES[0],
    author: typeof data.author === "string" ? data.author : "",
    email: typeof data.email === "string" ? data.email : "",
    target: typeof data.target === "string" ? data.target : "",
    title,
    body,
    createdAt: new Date().toISOString().slice(0, 10),
    reviewedAt: "",
  }) as StoredContribution | null;

  if (!entry) {
    return Response.json(
      { ok: false, error: "Contribuição inválida." },
      { status: 400 },
    );
  }

  // A escrita passa pelo armazenamento (lib/community). Com base de dados,
  // vale em produção; sem ela, só onde o disco é gravável.
  const gravavel = hasDatabase() || process.env.NODE_ENV !== "production";
  let persisted = false;

  if (gravavel) {
    try {
      await addContribution(entry);
      persisted = true;
    } catch {
      persisted = false;
    }
  }

  return Response.json({
    ok: true,
    persisted,
    id: entry.id,
    message: persisted
      ? "Contribuição registada. Obrigado."
      : "Contribuição recebida, mas não ficou guardada automaticamente — envia-a também por e-mail para não se perder.",
  });
}
