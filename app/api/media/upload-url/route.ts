import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { storageClientFromEnv } from "@/lib/media/storage-client";
import { checkMediaUploadRateLimit } from "@/lib/media/rate-limit";
import {
  FORUM_ALLOWED_MIME_TYPES,
  FORUM_UPLOAD_LIMITS,
  buildForumMediaKey,
  forumMediaExtension,
  isForumMimeType,
} from "@/lib/media/upload-config";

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

export async function POST(request: NextRequest) {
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

  const contentType = (payload as Record<string, unknown>).contentType;
  const size = (payload as Record<string, unknown>).size;

  if (!isForumMimeType(contentType)) return jsonError("formato-invalido", 415);
  if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) {
    return jsonError("ficheiro-vazio", 400);
  }
  if (size > FORUM_UPLOAD_LIMITS.maxBytes) {
    return jsonError("ficheiro-grande", 413, {
      maxBytes: FORUM_UPLOAD_LIMITS.maxBytes,
    });
  }

  let rate;
  try {
    rate = await checkMediaUploadRateLimit(user.id);
  } catch {
    return jsonError("rate-limit-indisponivel", 503);
  }
  if (!rate.allowed) {
    return jsonError("limite-de-uploads", 429, {
      retryAfterSeconds: rate.retryAfterSeconds,
      uploadsPerHour: FORUM_UPLOAD_LIMITS.uploadsPerHour,
    });
  }

  const storage = storageClientFromEnv();
  if (!storage) return jsonError("media-nao-configurado", 503);

  const key = buildForumMediaKey(user.id, forumMediaExtension(contentType));

  try {
    const presigned = await storage.presignPut({
      key,
      contentType,
      expiresIn: FORUM_UPLOAD_LIMITS.expiresInSeconds,
    });
    return NextResponse.json(
      {
        uploadUrl: presigned.url,
        method: presigned.method,
        headers: presigned.headers,
        publicUrl: presigned.publicUrl,
        key,
        expiresIn: FORUM_UPLOAD_LIMITS.expiresInSeconds,
        maxBytes: FORUM_UPLOAD_LIMITS.maxBytes,
        allowedTypes: Object.keys(FORUM_ALLOWED_MIME_TYPES),
      },
      { headers: NO_STORE },
    );
  } catch {
    return jsonError("falha-armazenamento", 502);
  }
}
