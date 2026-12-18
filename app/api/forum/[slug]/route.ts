import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  addForumReply,
  getForumThread,
  toggleForumThreadResolved,
} from "@/lib/forum";

type Context = { params: Promise<{ slug: string }> };

function revalidateForumPaths(slug: string) {
  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath("/pesquisar");
}

export async function GET(_request: Request, context: Context) {
  const { slug } = await context.params;
  const thread = await getForumThread(slug);
  if (!thread) {
    return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ thread });
}

export async function POST(request: Request, context: Context) {
  const { slug } = await context.params;
  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const result = await addForumReply(slug, {
    author: payload.author,
    body: payload.body,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  revalidateForumPaths(slug);

  return NextResponse.json({ thread: result.thread }, { status: 201 });
}

export async function PATCH(_request: Request, context: Context) {
  const { slug } = await context.params;
  const thread = await toggleForumThreadResolved(slug);
  if (!thread) {
    return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  }

  revalidateForumPaths(slug);

  return NextResponse.json({ thread });
}
