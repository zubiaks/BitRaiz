/**
 * BitRaiz
 *
 * GET /api/mensagens/[conversaId] — lista mensagens de uma conversa.
 * POST /api/mensagens/[conversaId] — envia uma nova mensagem na conversa.
 * DELETE /api/mensagens/[conversaId] — marca mensagens da conversa como lidas.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getMessagesStore } from "@/lib/messages";

type RouteContext = {
  params: Promise<{ conversaId: string }>;
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStore() {
  return NextResponse.json(
    { error: "indisponivel", message: "Base de dados nao configurada." },
    { status: 503 },
  );
}

/** GET — mensagens da conversa (mais recentes primeiro). */
export async function GET(_request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticacao obrigatoria para ver mensagens." },
      { status: 401 },
    );
  }

  const { conversaId } = await context.params;
  const store = await getMessagesStore();
  if (!store) return noStore();

  const { limit, before } = (() => {
    try {
      const url = new URL(_request as unknown as string);
      return {
        limit: url.searchParams.get("limit")
          ? Number(url.searchParams.get("limit"))
          : undefined,
        before: url.searchParams.get("before") || undefined,
      };
    } catch {
      return { limit: undefined, before: undefined };
    }
  })();

  try {
    const messages = await store.listMessages(conversaId, user.id, {
      limit,
      before,
    });
    return NextResponse.json({ messages }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Nao foi possível carregar as mensagens." },
      { status: 500 },
    );
  }
}

/** POST — envia uma nova mensagem na conversa.
 *  Corpo: { body }
 */
export async function POST(request: NextRequest, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticacao obrigatoria para enviar mensagens." },
      { status: 401 },
    );
  }

  const { conversaId } = await context.params;
  const store = await getMessagesStore();
  if (!store) return noStore();

  let body: { body?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalido." }, { status: 400 });
  }

  const messageBody = body.body ? String(body.body).trim() : "";
  if (!messageBody) {
    return NextResponse.json(
      { error: "A mensagem nao pode ficar vazia." },
      { status: 400 },
    );
  }
  if (messageBody.length > 5000) {
    return NextResponse.json(
      { error: "A mensagem e demasiado longa (maximo 5000 caracteres)." },
      { status: 400 },
    );
  }

  try {
    const message = await store.sendMessage(conversaId, user.id, messageBody);
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("participante")) {
      return NextResponse.json(
        { error: "Nao e participante desta conversa." },
        { status: 403 },
      );
    }
    return NextResponse.json(
      { error: "Nao foi possível enviar a mensagem." },
      { status: 500 },
    );
  }
}

/** DELETE — marca todas as mensagens nao lidas da conversa como lidas. */
export async function DELETE(_request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticacao obrigatoria." },
      { status: 401 },
    );
  }

  const { conversaId } = await context.params;
  const store = await getMessagesStore();
  if (!store) return noStore();

  try {
    await store.markAsRead(conversaId, user.id);
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Nao foi possível marcar as mensagens como lidas." },
      { status: 500 },
    );
  }
}
