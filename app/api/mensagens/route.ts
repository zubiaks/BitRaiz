/**
 * BitRaiz
 *
 * GET /api/mensagens — lista as conversas privadas do utilizador autenticado.
 * POST /api/mensagens — cria (ou reutiliza) uma conversa com outro utilizador.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getMessagesStore } from "@/lib/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function noStore() {
  return NextResponse.json(
    { error: "indisponivel", message: "Base de dados nao configurada." },
    { status: 503 },
  );
}

/** GET — lista de conversas com resumo da ultima mensagem. */
export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticacao obrigatoria para ver mensagens." },
      { status: 401 },
    );
  }

  const store = await getMessagesStore();
  if (!store) return noStore();

  try {
    const conversations = await store.listConversations(user.id);
    return NextResponse.json({ conversations }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Nao foi possível carregar as conversas." },
      { status: 500 },
    );
  }
}

/** POST — cria ou reutiliza uma conversa com outro utilizador.
 *  Corpo: { otherUserId }
 */
export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticacao obrigatoria para criar uma conversa." },
      { status: 401 },
    );
  }

  const store = await getMessagesStore();
  if (!store) return noStore();

  let body: { otherUserId?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalido." }, { status: 400 });
  }

  const otherUserId = body.otherUserId ? String(body.otherUserId).trim() : "";
  if (!otherUserId) {
    return NextResponse.json(
      { error: "Informe o id do utilizador com quem quer conversar." },
      { status: 400 },
    );
  }

  if (otherUserId === user.id) {
    return NextResponse.json(
      { error: "Nao e possivel criar uma conversa consigo mesmo." },
      { status: 400 },
    );
  }

  // Verifica que o outro utilizador existe.
  const other = await store.getUserById(otherUserId);
  if (!other) {
    return NextResponse.json(
      { error: "Utilizador nao encontrado." },
      { status: 404 },
    );
  }

  try {
    const conversationId = await store.findOrCreateConversation(
      user.id,
      otherUserId,
    );
    return NextResponse.json(
      {
        conversationId,
        otherParticipant: {
          id: other.id,
          handle: other.handle,
          nick: other.nick,
          displayName: other.displayName,
          avatarUrl: other.avatarUrl,
        },
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Nao foi possível criar a conversa." },
      { status: 500 },
    );
  }
}
