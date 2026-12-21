import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getActivityMentions } from "@/lib/activity";
import { getForumNotifications } from "@/lib/forum";
import { AreaId } from "@/lib/area";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function parseLimit(value: string | null): number {
  if (!value) return DEFAULT_LIMIT;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1 || n > MAX_LIMIT) return DEFAULT_LIMIT;
  return n;
}

function parseBool(value: string | null, fallback: boolean): boolean {
  if (value === null) return fallback;
  const v = value.trim().toLowerCase();
  if (v === "true" || v === "1") return true;
  if (v === "false" || v === "0") return false;
  return fallback;
}

function parseArea(value: string | null): string | undefined {
  if (!value) return undefined;
  const valid: AreaId[] = [
    "wiki",
    "resources",
    "labs",
    "projects",
    "forum",
    "spaces",
    "personal",
    "account",
  ];
  if (valid.includes(value as AreaId)) return value;
  return undefined;
}

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const url = new URL(request.url);
  const limit = parseLimit(url.searchParams.get("limit"));
  const cursor = url.searchParams.get("cursor") || undefined;
  const area = parseArea(url.searchParams.get("area"));
  const unreadOnly = parseBool(url.searchParams.get("unreadOnly"), false);

  const store = await getActivityMentions();
  const forumStore = await getForumNotifications();

  let mutedThreadSlugs: string[] = [];
  try {
    mutedThreadSlugs = (await forumStore.listMutedThreads(user.id)).map(
      (m) => m.threadSlug,
    );
  } catch {
    // silencioso: mutes são enriquecimento, não bloqueiam a leitura
  }

  const result = await store.listActivityMentions({
    userId: user.id,
    unreadOnly,
    area,
    limit,
    cursor,
    mutedThreadSlugs,
    hiddenReplyIds: [],
  });

  return NextResponse.json(result, { status: 200, headers: NO_STORE_HEADERS });
}
