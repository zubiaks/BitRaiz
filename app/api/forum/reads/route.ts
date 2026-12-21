import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getForumThreadReads } from "@/lib/forum";

/** Slug válido: letras, dígitos, hífen, underline; entre 3 e 80 caracteres. */
const SLUG_RE = /^[a-z0-9_-]{3,80}$/;

function noStore<T>(body: T, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function requireUser(): Promise<{ userId: string } | NextResponse> {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para registar leitura." },
      { status: 401 },
    );
  }
  return { userId: user.id };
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
  const lastReadAt = payload.lastReadAt;

  if (typeof threadSlug !== "string" || !SLUG_RE.test(threadSlug)) {
    return noStore(
      { error: "O campo 'threadSlug' é obrigatório e inválido." },
      400,
    );
  }

  if (typeof lastReadAt !== "string" || !lastReadAt) {
    return noStore(
      { error: "O campo 'lastReadAt' é obrigatório e inválido." },
      400,
    );
  }

  // Valida que é uma data ISO parseável.
  const parsed = new Date(lastReadAt);
  if (Number.isNaN(parsed.getTime())) {
    return noStore({ error: "A data 'lastReadAt' é inválida." }, 400);
  }

  const store = await getForumThreadReads();
  const record = await store.markThreadRead({
    userId: auth.userId,
    threadSlug,
    lastReadAt,
  });

  return noStore({ ok: true, record });
}
