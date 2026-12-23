import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { toggleForumThreadSolution, getForumThread } from "@/lib/forum";
import { userCan } from "@/lib/forum/access";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const data = payload as Record<string, unknown>;
  const slug =
    typeof data.slug === "string" && data.slug.length > 0
      ? data.slug
      : undefined;
  const replyId =
    typeof data.replyId === "string" && data.replyId.length > 0
      ? data.replyId
      : undefined;

  if (!slug || !replyId) {
    return NextResponse.json(
      { error: "slug e replyId são obrigatórios." },
      { status: 400 },
    );
  }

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
      { error: "Apenas o autor ou moderação pode marcar solução." },
      { status: 403 },
    );
  }

  const updated = await toggleForumThreadSolution(slug, replyId);
  if (!updated) {
    return NextResponse.json(
      { error: "Resposta não encontrada." },
      { status: 404 },
    );
  }

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath(`/forum/t/${thread.shortId ?? 0}-${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ thread: updated });
}
