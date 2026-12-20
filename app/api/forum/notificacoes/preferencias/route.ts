import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getForumNotifications } from "@/lib/forum";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,70}[a-z0-9])?$/;

function parseBool(value: unknown, fallback: boolean): boolean {
  if (value === true) return true;
  if (value === false) return false;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    if (v === "true" || v === "1") return true;
    if (v === "false" || v === "0") return false;
  }
  return fallback;
}

export async function GET(request?: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const searchParams = request
    ? new URL(request.url).searchParams
    : new URLSearchParams();
  const threadSlug = searchParams.get("threadSlug") ?? undefined;

  const store = await getForumNotifications();
  const prefs = await store.getNotificationPreferences(user.id);

  const payload: Record<string, unknown> = {
    ...prefs,
  };

  if (threadSlug !== undefined && SLUG_RE.test(threadSlug)) {
    const [isThreadMuted, mutedThreads] = await Promise.all([
      store.isThreadMuted(user.id, threadSlug),
      store.listMutedThreads(user.id),
    ]);
    payload.isThreadMuted = isThreadMuted;
    payload.mutedThreads = mutedThreads.map((m) => m.threadSlug);
  }

  return NextResponse.json(payload, { status: 200, headers: NO_STORE_HEADERS });
}

export async function PATCH(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { error: "invalid_payload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const record = body as Record<string, unknown>;
  const prefs: Record<string, boolean> = {};
  if (Object.prototype.hasOwnProperty.call(record, "notifyReplies")) {
    prefs.notifyReplies = parseBool(record.notifyReplies, true);
  }
  if (Object.prototype.hasOwnProperty.call(record, "notifyMentions")) {
    prefs.notifyMentions = parseBool(record.notifyMentions, true);
  }
  if (Object.prototype.hasOwnProperty.call(record, "notifyModeration")) {
    prefs.notifyModeration = parseBool(record.notifyModeration, true);
  }

  const threadSlug = record.threadSlug;
  const muted = record.muted;
  const store = await getForumNotifications();

  const hasThreadMute =
    typeof threadSlug === "string" &&
    typeof muted === "boolean" &&
    SLUG_RE.test(threadSlug);

  let updated: Awaited<ReturnType<typeof store.getNotificationPreferences>>;
  if (hasThreadMute) {
    if (muted) {
      await store.muteThread(user.id, threadSlug);
    } else {
      await store.unmuteThread(user.id, threadSlug);
    }
    updated = await store.getNotificationPreferences(user.id);
  } else if (Object.keys(prefs).length > 0) {
    updated = await store.upsertNotificationPreferences(user.id, prefs);
  } else {
    return NextResponse.json(
      { error: "no_preferences_provided" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const mutedThreads = (await store.listMutedThreads(user.id)).map(
    (m) => m.threadSlug,
  );
  const isThreadMuted =
    typeof threadSlug === "string" && SLUG_RE.test(threadSlug)
      ? await store.isThreadMuted(user.id, threadSlug)
      : undefined;

  return NextResponse.json(
    {
      ...updated,
      ...(isThreadMuted !== undefined ? { isThreadMuted } : {}),
      mutedThreads,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
