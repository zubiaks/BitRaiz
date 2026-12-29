import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { userCan } from "@/lib/forum/access";
import { getPostgresDialect } from "@/lib/db/postgres";

export const runtime = "nodejs";

type Body = {
  isPinned?: boolean;
  isLocked?: boolean;
  categoryId?: string;
  prefixId?: string | null;
};

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const user = await currentUser();
  if (!user || !userCan(user, "forum:moderate")) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }
  const { slug } = await params;
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const db = await getPostgresDialect();

  // Thread actual
  const tRes = await db.query(
    `select id, category_id from forum_threads where slug = $1 limit 1`,
    [slug],
  );
  const thread = tRes.rows[0];
  if (!thread)
    return NextResponse.json(
      { error: "Tópico não encontrado." },
      { status: 404 },
    );
  const threadId = String(thread.id);
  const oldCategoryId = thread.category_id ? String(thread.category_id) : null;
  // Contar respostas do tópico
  const rCount = await db.query(
    `select count(*)::int as c from forum_replies where thread_id = $1`,
    [threadId],
  );
  const repliesCount = Number(rCount.rows[0]?.c ?? 0);

  // Validações
  if (body.categoryId) {
    const c = await db.query(
      `select id from forum_categories where id = $1 limit 1`,
      [body.categoryId],
    );
    if (c.rows.length === 0)
      return NextResponse.json({ error: "Área inválida." }, { status: 400 });
  }
  if (body.prefixId) {
    const p = await db.query(
      `select id from forum_prefixes where id = $1 limit 1`,
      [body.prefixId],
    );
    if (p.rows.length === 0)
      return NextResponse.json({ error: "Prefixo inválido." }, { status: 400 });
  }

  await db.transaction(async (tx) => {
    const moving = !!body.categoryId && body.categoryId !== oldCategoryId;

    // Atualizar tópico (sem updated_at)
    const sets: string[] = [];
    const vals: (string | boolean | null)[] = [];
    let i = 1;
    if (typeof body.isPinned === "boolean") {
      sets.push(`is_pinned = $${i++}`);
      vals.push(body.isPinned);
    }
    if (typeof body.isLocked === "boolean") {
      sets.push(`is_locked = $${i++}`);
      vals.push(body.isLocked);
    }
    if (body.categoryId) {
      sets.push(`category_id = $${i++}`);
      vals.push(body.categoryId);
    }
    if (body.prefixId !== undefined) {
      sets.push(`prefix_id = $${i++}`);
      vals.push(body.prefixId);
    }
    if (sets.length > 0) {
      vals.push(threadId);
      await tx.query(
        `update forum_threads set ${sets.join(", ")} where id = $${i}`,
        vals,
      );
    }

    if (moving) {
      const newId = body.categoryId!;
      // decrementar antiga (o tópico já saiu da categoria antiga)
      if (oldCategoryId) {
        await tx.query(
          `update forum_categories set threads_count = greatest(0, threads_count - 1),
             replies_count = greatest(0, replies_count - $1) where id = $2`,
          [repliesCount, oldCategoryId],
        );
        const lastOld = await tx.query(
          `select id, updated_at from forum_threads
             where category_id = $1 order by updated_at desc limit 1`,
          [oldCategoryId],
        );
        if (lastOld.rows[0]) {
          const last = lastOld.rows[0] as { id: string; updated_at: string };
          await tx.query(
            `update forum_categories set last_thread_id = $1, last_activity_at = $2 where id = $3`,
            [last.id, last.updated_at, oldCategoryId],
          );
        } else {
          await tx.query(
            `update forum_categories set last_thread_id = null, last_activity_at = null where id = $1`,
            [oldCategoryId],
          );
        }
      }
      // incrementar nova (inclui o tópico movido, agora na categoria)
      await tx.query(
        `update forum_categories set threads_count = threads_count + 1,
           replies_count = replies_count + $1 where id = $2`,
        [repliesCount, newId],
      );
      const lastNew = await tx.query(
        `select id, updated_at from forum_threads
           where category_id = $1 order by updated_at desc limit 1`,
        [newId],
      );
      if (lastNew.rows[0]) {
        const last = lastNew.rows[0] as { id: string; updated_at: string };
        await tx.query(
          `update forum_categories set last_thread_id = $1, last_activity_at = $2 where id = $3`,
          [last.id, last.updated_at, newId],
        );
      }
    }
  });

  return NextResponse.json({ ok: true }, { status: 200 });
}
