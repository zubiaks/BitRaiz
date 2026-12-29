import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { currentUser, getAuthStore } from "@/lib/auth";
import {
  addForumReply,
  deleteForumThreadByAuthor,
  editForumThread,
  getForumThread,
  toggleForumThreadResolved,
} from "@/lib/forum";
import { userCan } from "@/lib/forum/access";
import { dispatchReplyNotifications } from "@/lib/forum/notify-reply";
import { getPostgresDialect } from "@/lib/db/postgres";
import { markMediaUploadsAttached } from "@/lib/media/uploads";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const thread = await getForumThread(slug);

  if (!thread) {
    return NextResponse.json(
      { error: "Tópico não encontrado." },
      { status: 404 },
    );
  }

  return NextResponse.json({ thread });
}

export async function POST(request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para responder." },
      { status: 401 },
    );
  }

  if (!userCan(user, "forum:post")) {
    return NextResponse.json(
      { error: "Sem permissão para responder a tópicos." },
      { status: 403 },
    );
  }

  const { slug } = await context.params;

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
  const rawMediaKeys = payload.mediaKeys;
  const mediaKeys: string[] = Array.isArray(rawMediaKeys)
    ? rawMediaKeys.filter((k): k is string => typeof k === "string")
    : [];

  const result = await addForumReply(slug, {
    author: user.displayName?.trim() || user.handle,
    authorId: user.id,
    body: payload.body,
  });

  if (!result.ok) {
    const status = result.error === "Tópico não encontrado." ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  await markMediaUploadsAttached(mediaKeys).catch(() => {
    // Não falha a resposta se a marcação de anexos falhar.
  });

  // Recompensa de karma por responder (+1).
  const dialect = await getPostgresDialect().catch(() => null);
  if (dialect) {
    await dialect
      .query("update users set karma = karma + 1 where id = $1", [user.id])
      .catch(() => {
        // Silencioso: não falha a resposta.
      });
  }

  const reply = result.thread.replies[result.thread.replies.length - 1];

  const authStore = await getAuthStore();
  const resolveUserIdsByHandle = async (handles: string[]) => {
    const resolved = new Map<string, string>();
    for (const handle of handles) {
      const user = await authStore.findUserByHandle(handle).catch(() => null);
      if (user) resolved.set(handle, user.id);
    }
    return resolved;
  };

  void dispatchReplyNotifications({
    threadSlug: slug,
    replyId: reply.id,
    actorUserId: user.id,
    threadAuthorUserId: result.thread.authorId ?? "",
    body: typeof payload.body === "string" ? payload.body : "",
    resolveUserIdsByHandle,
  }).catch(() => {
    // Notificações são oportunistas e não devem falhar a resposta já persistida.
  });

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ thread: result.thread }, { status: 201 });
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para alterar o estado." },
      { status: 401 },
    );
  }

  const { slug } = await context.params;
  const thread = await getForumThread(slug);

  if (!thread) {
    return NextResponse.json(
      { error: "Tópico não encontrado." },
      { status: 404 },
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

  // ── Edição de título/corpo pelo autor (ou moderação) ─────────────────────
  if ("title" in payload || "body" in payload) {
    const isAuthor = thread.authorId === user.id;
    const isMod = userCan(user, "forum:moderate");
    if (!isAuthor && !isMod) {
      return NextResponse.json(
        { error: "Apenas o autor ou moderação pode editar este tópico." },
        { status: 403 },
      );
    }
    if (thread.locked && !isMod) {
      return NextResponse.json(
        { error: "Este tópico está bloqueado para edição." },
        { status: 403 },
      );
    }

    const result = await editForumThread(slug, {
      title: payload.title,
      body: payload.body,
    });

    if (!result.ok) {
      const status = result.error === "Tópico não encontrado." ? 404 : 400;
      return NextResponse.json({ error: result.error }, { status });
    }

    revalidatePath("/forum");
    revalidatePath(`/forum/${slug}`);
    revalidatePath("/pesquisar");

    return NextResponse.json({ thread: result.thread });
  }

  // ── Alternar resolução (estado existente) ────────────────────────────────
  const canToggle =
    userCan(user, "forum:moderate") || userCan(user, "forum:resolve_own");
  if (!canToggle) {
    return NextResponse.json(
      { error: "Sem permissão para alterar o estado do tópico." },
      { status: 403 },
    );
  }

  const updated = await toggleForumThreadResolved(slug);

  if (!updated) {
    return NextResponse.json(
      { error: "Tópico não encontrado." },
      { status: 404 },
    );
  }

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ thread: updated });
}

export async function DELETE(request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para remover o tópico." },
      { status: 401 },
    );
  }

  const { slug } = await context.params;
  const thread = await getForumThread(slug);

  if (!thread) {
    return NextResponse.json(
      { error: "Tópico não encontrado." },
      { status: 404 },
    );
  }

  const isAuthor = thread.authorId === user.id;
  const isMod = userCan(user, "forum:moderate");
  if (!isAuthor && !isMod) {
    return NextResponse.json(
      { error: "Apenas o autor ou moderação pode remover este tópico." },
      { status: 403 },
    );
  }

  if (thread.locked && !isMod) {
    return NextResponse.json(
      { error: "Este tópico está bloqueado para remoção." },
      { status: 403 },
    );
  }

  const result = await deleteForumThreadByAuthor(slug);
  if (!result.ok) {
    const status = result.error === "Tópico não encontrado." ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ ok: true });
}
