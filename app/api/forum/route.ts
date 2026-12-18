import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { createForumThread, getForumThreads } from "@/lib/forum";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const threads = await getForumThreads({
    category: searchParams.get("category") ?? undefined,
    q: searchParams.get("q") ?? undefined,
    onlyOpen: searchParams.get("abertos") === "1",
  });
  return NextResponse.json({ threads });
}

export async function POST(request: Request) {
  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const result = await createForumThread({
    title: payload.title,
    body: payload.body,
    category: payload.category,
    author: payload.author,
    tags: payload.tags,
    labHref: payload.labHref,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  revalidatePath("/forum");
  revalidatePath("/pesquisar");

  return NextResponse.json({ thread: result.thread }, { status: 201 });
}
