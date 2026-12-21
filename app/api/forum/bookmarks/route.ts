import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";

/** Slug válido: letras, dígitos, hífen, underline; entre 3 e 80 caracteres. */
const SLUG_RE = /^[a-z0-9_-]{3,80}$/;

async function requireUser(): Promise<{ userId: string } | NextResponse> {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para gerir guardados." },
      { status: 401 },
    );
  }
  return { userId: user.id };
}

function noStore<T>(body: T, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(_request: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(_request.url);
  const threadSlug = searchParams.get("threadSlug");

  if (threadSlug !== null && !SLUG_RE.test(threadSlug)) {
    return noStore({ error: "Slug inválido." }, 400);
  }

  let db;
  try {
    db = await getPostgresDialect();
  } catch {
    return noStore({ error: "Base de dados indisponível." }, 503);
  }

  try {
    if (threadSlug) {
      const { rows } = await db.query(
        `select thread_slug from forum_thread_bookmarks
           where user_id = $1 and thread_slug = $2`,
        [auth.userId, threadSlug],
      );
      return noStore({ bookmarked: rows.length > 0 });
    }

    const { rows } = await db.query(
      `select thread_slug from forum_thread_bookmarks
         where user_id = $1
         order by created_at desc`,
      [auth.userId],
    );
    return noStore({
      bookmarks: rows.map((r) => String(r.thread_slug)),
    });
  } finally {
    // O dialect é partilhado em cache — não fecha por pedido.
  }
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return noStore({ error: "JSON inválido." }, 400);
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return noStore({ error: "Corpo inválido." }, 400);
  }

  const payload = raw as Record<string, unknown>;
  const threadSlug = payload.threadSlug;

  if (typeof threadSlug !== "string" || !SLUG_RE.test(threadSlug)) {
    return noStore(
      { error: "O campo 'threadSlug' é obrigatório e inválido." },
      400,
    );
  }

  let db;
  try {
    db = await getPostgresDialect();
  } catch {
    return noStore({ error: "Base de dados indisponível." }, 503);
  }

  try {
    await db.query(
      `insert into forum_thread_bookmarks (user_id, thread_slug, created_at)
       values ($1, $2, $3)
       on conflict (user_id, thread_slug) do nothing`,
      [auth.userId, threadSlug, new Date()],
    );
    return noStore({ ok: true, bookmarked: true });
  } finally {
    // O dialect é partilhado em cache — não fecha por pedido.
  }
}

export async function DELETE(request: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return noStore({ error: "JSON inválido." }, 400);
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return noStore({ error: "Corpo inválido." }, 400);
  }

  const payload = raw as Record<string, unknown>;
  const threadSlug = payload.threadSlug;

  if (typeof threadSlug !== "string" || !SLUG_RE.test(threadSlug)) {
    return noStore(
      { error: "O campo 'threadSlug' é obrigatório e inválido." },
      400,
    );
  }

  let db;
  try {
    db = await getPostgresDialect();
  } catch {
    return noStore({ error: "Base de dados indisponível." }, 503);
  }

  try {
    await db.query(
      `delete from forum_thread_bookmarks
         where user_id = $1 and thread_slug = $2`,
      [auth.userId, threadSlug],
    );
    return noStore({ ok: true, bookmarked: false });
  } finally {
    // O dialect é partilhado em cache — não fecha por pedido.
  }
}
