import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getActivityMentions } from "@/lib/activity";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function PATCH(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  let body: { ids?: unknown; markAllRead?: unknown; before?: unknown };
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

  const store = await getActivityMentions();

  if (body.markAllRead === true) {
    const before =
      typeof body.before === "string" && body.before.length > 0
        ? body.before
        : undefined;
    const updated = await store.markAllMentionsRead(user.id, before);
    const unreadCount = await store.unreadCount(user.id);
    return NextResponse.json(
      { updated, unreadCount },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  if (Array.isArray(body.ids) && body.ids.length > 0) {
    const validIds = body.ids.filter(
      (id): id is string => typeof id === "string" && id.length >= 1,
    );
    if (validIds.length === 0) {
      return NextResponse.json(
        { error: "invalid_payload" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    let updated = 0;
    for (const id of validIds) {
      const result = await store.markMentionRead(id, user.id);
      if (result.ok) updated += 1;
    }
    const unreadCount = await store.unreadCount(user.id);
    return NextResponse.json(
      { updated, unreadCount },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { error: "invalid_payload" },
    { status: 400, headers: NO_STORE_HEADERS },
  );
}
