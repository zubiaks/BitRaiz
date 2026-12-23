import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";
import { storageClientFromEnv } from "@/lib/media/storage-client";
import {
  FORUM_UPLOAD_LIMITS,
  forumMediaPublicUrl,
  isForumMediaKey,
  isForumMimeType,
} from "@/lib/media/upload-config";
import { recordMediaUploadPending } from "@/lib/media/uploads";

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

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return jsonError("sem-sessao", 401);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("json-invalido", 400);
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return jsonError("corpo-invalido", 400);
  }

  const key = (payload as Record<string, unknown>).key;
  if (typeof key !== "string" || !isForumMediaKey(key, user.id)) {
    return jsonError("chave-invalida", 403);
  }

  const storage = storageClientFromEnv();
  if (!storage) return jsonError("media-nao-configurado", 503);

  const verified = await storage.verifyImage(key, FORUM_UPLOAD_LIMITS.maxBytes);

  if (!verified || !isForumMimeType(verified.mime)) {
    await storage.delete(key).catch(() => {
      // best-effort cleanup
    });
    return jsonError("imagem-invalida", 422);
  }

  const url = forumMediaPublicUrl(key);
  if (!url) return jsonError("media-nao-configurado", 503);

  try {
    await recordMediaUploadPending(key, user.id, url);
  } catch {
    // Não bloqueia a confirmação se o registo de rastreio falhar.
  }

  return NextResponse.json(
    { url, key, contentType: verified.mime, size: verified.size },
    { headers: NO_STORE },
  );
}
