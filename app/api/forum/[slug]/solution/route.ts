import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { awardPointsAndKarma } from "@/lib/auth/points";
import { getForumThread } from "@/lib/forum";
import { setForumThreadSolution } from "@/lib/forum";
import { getForumNotifications } from "@/lib/forum";
import { userCan } from "@/lib/forum/access";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para alterar a solução." },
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
      {
        error: "Apenas o autor do tópico ou moderação pode definir a solução.",
      },
      { status: 403 },
    );
  }

  if (thread.locked && !isMod) {
    return NextResponse.json(
      { error: "Este tópico está bloqueado para alteração de solução." },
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
  const postId =
    typeof payload.postId === "string" && payload.postId.length > 0
      ? payload.postId
      : null;

  const updated = await setForumThreadSolution(slug, postId);

  if (!updated) {
    return NextResponse.json(
      { error: "Resposta não encontrada neste tópico." },
      { status: 404 },
    );
  }

  // Notifica o autor da resposta marcada como solução e recompensa-o.
  if (postId) {
    const solutionReply = updated.replies.find((r) => r.id === postId);
    if (solutionReply?.authorId && solutionReply.authorId !== user.id) {
      const store = await getForumNotifications();
      await store
        .createNotification({
          userId: solutionReply.authorId,
          actorUserId: user.id,
          threadSlug: slug,
          replyId: postId,
          kind: "solution",
        })
        .catch(() => {
          // Notificações são oportunistas.
        });

      // Recompensa o autor da resposta marcada como solução (+10 pts, +5 karma).
      await awardPointsAndKarma({
        userId: solutionReply.authorId,
        action: "forum_solution",
        referenceId: postId,
        referenceType: "reply",
      }).catch(() => {
        // Silencioso: não falha a definição da solução.
      });
    }
  }

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath(`/forum/t/${thread.shortId ?? 0}-${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ thread: updated });
}
