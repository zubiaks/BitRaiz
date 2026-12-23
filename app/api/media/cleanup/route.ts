import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { userCan } from "@/lib/forum/access";
import { cleanupOrphanedMediaUploads } from "@/lib/media/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };

function jsonError(
  error: string,
  status: number,
  extra?: Record<string, unknown>,
) {
  return NextResponse.json({ error, ...extra }, { status, headers: NO_STORE });
}

/** Comparação de tempos constantes para o segredo do cron. */
function safeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const enc = new TextEncoder();
  const da = enc.encode(a);
  const db = enc.encode(b);
  if (da.length !== db.length) return false;
  let diff = 0;
  for (let i = 0; i < da.length; i++) diff |= da[i] ^ db[i];
  return diff === 0;
}

/**
 * Autoriza a limpeza por duas vias:
 * 1. Cron da Vercel: `Authorization: Bearer $CRON_SECRET` (Vercel envia isto
 *    automaticamente quando a variável CRON_SECRET está definida).
 * 2. Sessão de moderador (`forum:moderate`).
 *
 * A Vercel invoca os cron jobs com GET por omissão; aceitamos GET e POST.
 */
async function handle(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const isCron =
    !!cronSecret && !!auth && safeEqual(auth, `Bearer ${cronSecret}`);

  if (!isCron) {
    const user = await currentUser();
    if (!user) return jsonError("sem-sessao", 401);
    if (!userCan(user, "forum:moderate")) {
      return jsonError("sem-permissao", 403);
    }
  }

  let result;
  try {
    result = await cleanupOrphanedMediaUploads(24);
  } catch {
    return jsonError("limpeza-falhou", 500);
  }

  return NextResponse.json(
    { cleaned: result.deletedKeys.length, keys: result.deletedKeys },
    { headers: NO_STORE },
  );
}

export async function GET(req: Request) {
  return handle(req);
}

export async function POST(req: Request) {
  return handle(req);
}
