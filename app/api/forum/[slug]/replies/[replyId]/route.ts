import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import {
  editForumReply,
  deleteForumReplyByAuthor,
  getForumThread,
} from "@/lib/forum";
import { userCan } from "@/lib/forum/access";

type RouteContext = {
  params: Promise<{ slug: string; replyId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401 },
    );
  }

  const { slug, replyId } = await context.params;
  const thread = await getForumThread(slug);
  if (!thread) {
    return NextResponse.json(
      { error: "Tópico não encontrado." },
      { status: 404 },
    );
  }

  const reply = thread.replies.find((r) => r.id === replyId);
  if (!reply) {
    return NextResponse.json(
      { error: "Resposta não encontrada." },
      { status: 404 },
    );
  }

  const isAuthor = reply.authorId === user.id;
  const isMod = userCan(user, "forum:moderate");
  if (!isAuthor && !isMod) {
    return NextResponse.json(
      { error: "Apenas o autor ou moderação pode editar esta resposta." },
      { status: 403 },
    );
  }

  if (thread.locked && !isMod) {
    return NextResponse.json(
      { error: "Este tópico está bloqueado para edição." },
      { status: 403 },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const payload = raw as Record<string, unknown>;
  if (typeof payload.body !== "string" || !payload.body.trim()) {
    return NextResponse.json({ error: "Corpo obrigatório." }, { status: 400 });
  }

  const result = await editForumReply(slug, replyId, { body: payload.body });
  if (!result.ok) {
    const status = result.error === "Tópico não encontrado." ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ thread: result.thread });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401 },
    );
  }

  const { slug, replyId } = await context.params;
  const thread = await getForumThread(slug);
  if (!thread) {
    return NextResponse.json(
      { error: "Tópico não encontrado." },
      { status: 404 },
    );
  }

  const reply = thread.replies.find((r) => r.id === replyId);
  if (!reply) {
    return NextResponse.json(
      { error: "Resposta não encontrada." },
      { status: 404 },
    );
  }

  const isAuthor = reply.authorId === user.id;
  const isMod = userCan(user, "forum:moderate");
  if (!isAuthor && !isMod) {
    return NextResponse.json(
      { error: "Apenas o autor ou moderação pode remover esta resposta." },
      { status: 403 },
    );
  }

  if (thread.locked && !isMod) {
    return NextResponse.json(
      { error: "Este tópico está bloqueado para remoção." },
      { status: 403 },
    );
  }

  const result = await deleteForumReplyByAuthor(slug, replyId);
  if (!result.ok) {
    const status = result.error === "Tópico não encontrado." ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ ok: true });
}
