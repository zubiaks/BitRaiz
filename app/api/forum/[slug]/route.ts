import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  addForumReply,
  getForumThread,
  toggleForumThreadResolved,
} from "@/lib/forum";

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

  revalidatePath("/forum");
  revalidatePath(`/forum/${slug}`);
  revalidatePath("/pesquisar");

  return NextResponse.json({ thread: result.thread }, { status: 201 });
}

export async function PATCH(_request: Request, context: RouteContext) {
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
