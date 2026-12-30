import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { awardPointsAndKarma } from "@/lib/auth/points";
import { appendAuditEntry } from "@/lib/admin/audit";
import { getPostgresDialect } from "@/lib/db/postgres";
import { createForumThread, getForumThreads } from "@/lib/forum";
import { subjectFromAuthUser, userCan } from "@/lib/forum/access";
import { getForumDirectoryTree } from "@/lib/forum/directory";
import { validateForumPostPayload } from "@/lib/forum/post-payload";
import { markMediaUploadsAttached } from "@/lib/media/uploads";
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

  // Validação de categoryId e prefixId (taxonomia nova)
  const categoryId =
    typeof rawRecord.categoryId === "string" ? rawRecord.categoryId.trim() : "";
  const prefixId =
    typeof rawRecord.prefixId === "string" ? rawRecord.prefixId.trim() : null;

  if (categoryId) {
    const cRes = await (
      await getPostgresDialect()
    ).query(
      `select id, is_staff_only from forum_categories where id = $1 limit 1`,
      [categoryId],
    );
    const cat = cRes.rows[0];
    if (!cat) {
      return NextResponse.json({ error: "Área inválida." }, { status: 400 });
    }
    const isStaff =
      userCan(user, "forum:moderate") || userCan(user, "forum:moderate_all");
    if (cat.is_staff_only && !isStaff) {
      return NextResponse.json(
        { error: "Sem permissão para esta área." },
        { status: 403 },
      );
    }
  }
  if (prefixId) {
    const pRes = await (
      await getPostgresDialect()
    ).query(
      `select id, is_staff_only from forum_prefixes where id = $1 limit 1`,
      [prefixId],
    );
    const pref = pRes.rows[0];
    if (!pref) {
      return NextResponse.json({ error: "Prefixo inválido." }, { status: 400 });
    }
    const isStaff =
      userCan(user, "forum:moderate") || userCan(user, "forum:moderate_all");
    if (pref.is_staff_only && !isStaff) {
      return NextResponse.json(
        { error: "Sem permissão para este prefixo." },
        { status: 403 },
      );
    }
  }

  const result = await createForumThread({
    title: data.title,
    body: data.body,
    category: data.category,
    author:
      typeof rawRecord.author === "string" && rawRecord.author.trim()
        ? rawRecord.author.trim()
        : (user.nick ??
          user.displayName?.trim() ??
          user.handle ??
          user.email ??
          user.id),
    authorId: user.id,
    tags: data.tags,
    labHref:
      typeof rawRecord.labHref === "string" ? rawRecord.labHref : undefined,
    vibe: data.vibe,
    nodeId: data.nodeId,
    pinned: data.pinned,
    locked: data.locked,
    categoryId,
    prefixId,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await markMediaUploadsAttached(data.mediaKeys).catch(() => {
    // Não falha a criação do tópico se a marcação de anexos falhar.
  });

  // Recompensa de pontos e karma por criar tópico.
  await awardPointsAndKarma({
    userId: user.id,
    action: "forum_topic",
    referenceId: result.thread.id,
    referenceType: "topic",
  }).catch(() => {
    // Silencioso: não falha a criação do tópico.
  });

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
