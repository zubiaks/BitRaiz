import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { appendAuditEntry } from "@/lib/admin/audit";
import { createForumThread, getForumThreads } from "@/lib/forum";
import { subjectFromAuthUser, userCan } from "@/lib/forum/access";
import { getForumDirectoryTree } from "@/lib/forum/directory";
import { validateForumPostPayload } from "@/lib/forum/post-payload";
import type { ForumNodeBranch } from "@/lib/forum/tree";
import { applyForumFilters, parseForumFilters } from "@/lib/forum/filters";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function findNodeInTree(
  branches: readonly ForumNodeBranch[],
  targetId: string,
): ForumNodeBranch | null {
  for (const branch of branches) {
    if (branch.id === targetId) return branch;
    const nested = findNodeInTree(branch.children, targetId);
    if (nested) return nested;
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filters = parseForumFilters(searchParams);

    // Retrocompatibilidade: `abertos=1` força estado=aberto.
    if (searchParams.get("abertos") === "1") {
      filters.estado = "aberto";
    }

    const threads = await getForumThreads({
      category: searchParams.get("categoria") ?? undefined,
      q: filters.q,
    });

    const {
      threads: paginated,
      total,
      hasMore,
    } = applyForumFilters(threads, filters);

    return NextResponse.json(
      { threads: paginated, total, hasMore, filters },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { threads: [], total: 0, hasMore: false, filters: { sort: "recentes" } },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para criar tópicos." },
      { status: 401 },
    );
  }

  if (!userCan(user, "forum:post")) {
    return NextResponse.json(
      { error: "Sem permissão para criar tópicos." },
      { status: 403 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const subject = subjectFromAuthUser(user);
  const validated = validateForumPostPayload(payload, subject);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { data } = validated;

  if (data.nodeId) {
    const tree = getForumDirectoryTree(user);
    const targetNode = findNodeInTree(tree, data.nodeId);
    if (!targetNode) {
      return NextResponse.json(
        { error: "Nó da árvore inexistente ou sem acesso." },
        { status: 404 },
      );
    }

    const canBypassLock =
      userCan(user, "forum:moderate") || userCan(user, "forum:moderate_all");
    if (targetNode.isLocked && !canBypassLock) {
      return NextResponse.json(
        { error: "Esta secção está bloqueada para novos posts normais." },
        { status: 403 },
      );
    }
  }

  const rawRecord =
    typeof payload === "object" && payload !== null
      ? (payload as Record<string, unknown>)
      : {};

  const result = await createForumThread({
    title: data.title,
    body: data.body,
    category: data.category,
    author:
      typeof rawRecord.author === "string" && rawRecord.author.trim()
        ? rawRecord.author.trim()
        : (user.email ?? user.id),
    authorId: user.id,
    tags: data.tags,
    labHref:
      typeof rawRecord.labHref === "string" ? rawRecord.labHref : undefined,
    vibe: data.vibe,
    nodeId: data.nodeId,
    pinned: data.pinned,
    locked: data.locked,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  if (data.announceInStaff) {
    await appendAuditEntry({
      actorId: subject.id,
      actorRole: subject.role,
      action: "forum.staff_announce",
      targetType: "thread",
      targetId: result.thread.id,
      summary: `Anúncio registado em staff (${data.vibe}): ${data.title}`,
    });
  }

  revalidatePath("/forum");
  revalidatePath("/pesquisar");
  if (data.announceInStaff) {
    revalidatePath("/admin");
  }

  return NextResponse.json(
    {
      thread: result.thread,
      meta: {
        vibe: data.vibe,
        nodeId: data.nodeId ?? null,
        pinned: data.pinned,
        locked: data.locked,
        announcedInStaff: data.announceInStaff,
      },
    },
    { status: 201 },
  );
}
