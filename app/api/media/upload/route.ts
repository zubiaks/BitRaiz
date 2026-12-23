import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";
import {
  ALLOWED_MEDIA_TYPES,
  mediaConfigured,
  MEDIA_LIMITS,
} from "@/lib/media/config";
import { mediaKey, parseMediaKey } from "@/lib/media/keys";
import { detectMime } from "@/lib/media/validation";
import { normalizeImage } from "@/lib/media/normalize";
import { storageClientFromEnv } from "@/lib/media/storage-client";
import { checkMediaUploadRateLimit } from "@/lib/media/rate-limit";
import { buildForumMediaKey } from "@/lib/media/upload-config";
import { FORUM_UPLOAD_LIMITS } from "@/lib/media/upload-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 8000;

function unauthorised() {
  return NextResponse.json(
    { error: "sem-sessao" },
    { status: 401, headers: { "cache-control": "no-store" } },
  );
}

function badRequest(reason: string) {
  return NextResponse.json(
    { error: reason },
    { status: 400, headers: { "cache-control": "no-store" } },
  );
}

function notConfigured() {
  return NextResponse.json(
    { error: "media-nao-configurado" },
    { status: 503, headers: { "cache-control": "no-store" } },
  );
}

function tooLarge() {
  return NextResponse.json(
    { error: "ficheiro-grande" },
    { status: 413, headers: { "cache-control": "no-store" } },
  );
}

function badFormat() {
  return NextResponse.json(
    { error: "formato-invalido" },
    { status: 415, headers: { "cache-control": "no-store" } },
  );
}

function badUrl() {
  return NextResponse.json(
    { error: "url-invalida" },
    { status: 400, headers: { "cache-control": "no-store" } },
  );
}

function storageError() {
  return NextResponse.json(
    { error: "falha-armazenamento" },
    { status: 502, headers: { "cache-control": "no-store" } },
  );
}

function versionFromUrl(url: string | null): number {
  if (!url) return 0;
  const m = url.match(/\/v(\d+)\.[a-z0-9]+(?:\?|$)/i);
  return m ? Number(m[1]) : 0;
}

function isSafeRemoteUrl(raw: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "::1")
    return false;
  if (
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.")
  )
    return false;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false;
  return true;
}

async function fetchRemoteBuffer(
  url: string,
  maxBytes: number,
): Promise<Buffer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
    });
    if (!res.ok) return null;
    const contentLength = res.headers.get("content-length");
    if (contentLength && Number(contentLength) > maxBytes) return null;
    const arr = await res.arrayBuffer();
    if (arr.byteLength > maxBytes) return null;
    return Buffer.from(arr);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) return unauthorised();

  if (!mediaConfigured()) return notConfigured();

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("form-invalido");
  }

  const kind = formData.get("kind");
  if (kind !== "avatar" && kind !== "signature" && kind !== "forum") {
    return badRequest("kind-invalido");
  }
  const isForum = kind === "forum";
  const sizeLimit = isForum ? FORUM_UPLOAD_LIMITS.maxBytes : MAX_FILE_BYTES;

  if (isForum) {
    try {
      const rate = await checkMediaUploadRateLimit(user.id);
      if (!rate.allowed) {
        return NextResponse.json(
          {
            error: "limite-de-uploads",
            retryAfterSeconds: rate.retryAfterSeconds,
          },
          {
            status: 429,
            headers: { "cache-control": "no-store" },
          },
        );
      }
    } catch {
      return storageError();
    }
  }

  const urlField = formData.get("url");
  const fileField = formData.get("file");
  const hasUrl = typeof urlField === "string" && urlField.trim().length > 0;
  const hasFile = fileField instanceof File;

  if (hasUrl === hasFile) {
    return badRequest("enviar-url-ou-ficheiro");
  }

  let buffer: Buffer;
  if (hasUrl) {
    const rawUrl = String(urlField).trim();
    if (!isSafeRemoteUrl(rawUrl)) return badUrl();
    const fetched = await fetchRemoteBuffer(rawUrl, sizeLimit);
    if (!fetched) return badFormat();
    buffer = fetched;
  } else {
    const file = fileField as File;
    if (file.size <= 0) return badRequest("ficheiro-vazio");
    if (file.size > sizeLimit) return tooLarge();
    buffer = Buffer.from(await file.arrayBuffer());
  }

  if (buffer.length <= 0) return badRequest("ficheiro-vazio");
  if (buffer.length > sizeLimit) return tooLarge();

  const mime = detectMime(buffer);
  if (!mime) return badFormat();
  if (isForum) {
    if (
      mime !== "image/png" &&
      mime !== "image/jpeg" &&
      mime !== "image/webp"
    ) {
      return badFormat();
    }
  } else if (!(mime in ALLOWED_MEDIA_TYPES)) {
    return badFormat();
  }

  const limits = MEDIA_LIMITS[kind];
  if (buffer.length > limits.maxBytes) return tooLarge();

  let normalized: { buffer: Buffer; mime: "image/webp" };
  try {
    normalized = await normalizeImage(buffer, kind);
  } catch {
    return badFormat();
  }

  const storage = storageClientFromEnv();
  if (!storage) return notConfigured();

  const currentUrl = isForum
    ? null
    : kind === "avatar"
      ? user.avatarUrl
      : user.signature;
  const nextVersion = versionFromUrl(currentUrl) + 1;
  const key = isForum
    ? buildForumMediaKey(user.id, "webp")
    : mediaKey(kind, user.id, nextVersion, "webp");

  let putResult: { url: string };
  try {
    putResult = await storage.put({
      key,
      contentType: "image/webp",
      body: normalized.buffer,
      metadata: { ownerId: user.id, kind },
    });
  } catch {
    return storageError();
  }

  if (isForum) {
    return NextResponse.json(
      { url: putResult.url, key },
      { headers: { "cache-control": "no-store" } },
    );
  }

  try {
    const db = await getPostgresDialect();
    const column = kind === "avatar" ? "avatar_url" : "signature";
    await db.query(
      `update users set ${column} = $1, updated_at = now() where id = $2`,
      [putResult.url, user.id],
    );
  } catch {
    try {
      await storage.delete(key);
    } catch {
      // best-effort cleanup; leave orphan for lifecycle rule
    }
    return storageError();
  }

  if (currentUrl) {
    const oldKey = currentUrl.split("/").slice(-3).join("/");
    const parsed = parseMediaKey(oldKey);
    if (parsed && parsed.userId === user.id) {
      void storage.delete(oldKey).catch(() => {
        // best-effort; lifecycle rule cleans orphans
      });
    }
  }

  return NextResponse.json(
    { url: putResult.url, key },
    { headers: { "cache-control": "no-store" } },
  );
}
