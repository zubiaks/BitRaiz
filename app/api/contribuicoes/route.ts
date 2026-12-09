import type { NextRequest } from "next/server";
import {
  CONTRIBUTION_TYPES,
  CONTRIBUTION_STATUSES,
  normalise,
  type StoredContribution,
} from "@/lib/contributions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Recebe uma contribuição e escreve-a em `content/contribuicoes.json`.
 *
 * LIMITAÇÃO CONHECIDA: num ambiente serverless (Vercel) o sistema de
 * ficheiros é só de leitura e as escritas não persistem entre invocações.
 * Por isso a rota devolve sempre `persisted: false` em produção e o texto
 * da contribuição é entregue por e-mail ao mantenedor. Ver
 * docs/COMUNIDADE.md → «Porque é que não há base de dados».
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

  const writable = process.env.NODE_ENV !== "production";
  let persisted = false;

  if (writable) {
    try {
      const fs = await import("node:fs/promises");
      const path = await import("node:path");
      const store = path.join(process.cwd(), "content", "contribuicoes.json");
      const source = await fs.readFile(store, "utf8");
      const parsed = JSON.parse(source) as { contributions?: unknown[] };
      parsed.contributions = [...(parsed.contributions ?? []), entry];
      await fs.writeFile(store, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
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
      : "Contribuição recebida. Como o sítio é estático, ela não fica guardada automaticamente — envia-a também por e-mail para não se perder.",
  });
}
