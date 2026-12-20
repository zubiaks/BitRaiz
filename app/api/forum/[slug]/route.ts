import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { currentUser, getAuthStore } from "@/lib/auth";
import {
  addForumReply,
  getForumThread,
  toggleForumThreadResolved,
} from "@/lib/forum";
import { userCan } from "@/lib/forum/access";
import { dispatchReplyNotifications } from "@/lib/forum/notify-reply";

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
  const result = await addForumReply(slug, {
    author: payload.author,
    body: payload.body,
  });

  if (!result.ok) {
    const status = result.error === "Tópico não encontrado." ? 404 : 400;
    return NextResponse.json({ error: result.error }, { status });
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

export async function PATCH(_request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para alterar o estado." },
      { status: 401 },
    );
  }

  const canToggle =
    userCan(user, "forum:moderate") || userCan(user, "forum:resolve_own");
  if (!canToggle) {
    return NextResponse.json(
      { error: "Sem permissão para alterar o estado do tópico." },
      { status: 403 },
    );
  }

  const { slug } = await context.params;
  const thread = await toggleForumThreadResolved(slug);

  if (!thread) {
    return NextResponse.json(
      { error: "Tópico não encontrado." },
      { status: 404 },
    );
  }

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ thread });
}
