import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";
import {
  cleanupPresence,
  countPresence,
  listOnlineUsers,
  upsertPresence,
} from "@/lib/forum/presence";

async function requireOrAnon(): Promise<
  { userId: string | null } | NextResponse
> {
  const user = await currentUser();
  return { userId: user?.id ?? null };
}

function noStore<T>(body: T, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  let db;
  try {
    db = await getPostgresDialect();
  } catch {
    return noStore({ error: "Base de dados indisponível." }, 503);
  }

  let currentUserId: string | null = null;
  let currentUserHandle: string | null = null;
  try {
    const user = await currentUser();
    if (user) {
      currentUserId = user.id;
      currentUserHandle = user.handle;
    }
  } catch {
    // Sem sessão — continua como anónimo.
  }

  try {
    const [presence, utilizadores] = await Promise.all([
      countPresence(db),
      listOnlineUsers(db),
    ]);
    return noStore({
      ...presence,
      utilizadores,
      currentUser:
        currentUserId && currentUserHandle
          ? { id: currentUserId, handle: currentUserHandle }
          : null,
    });
  } finally {
    // O dialect é partilhado em cache — não fecha por pedido.
  }
}

export async function POST(request: Request) {
  const auth = await requireOrAnon();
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
  const sessionKey = payload.sessionKey;

  if (typeof sessionKey !== "string" || sessionKey.length < 8) {
    return noStore({ error: "O campo 'sessionKey' é obrigatório." }, 400);
  }

  let db;
  try {
    db = await getPostgresDialect();
  } catch {
    return noStore({ error: "Base de dados indisponível." }, 503);
  }

  try {
    await upsertPresence(db, sessionKey, auth.userId);
    await cleanupPresence(db);
    return noStore({ ok: true });
  } finally {
    // O dialect é partilhado em cache — não fecha por pedido.
  }
}
