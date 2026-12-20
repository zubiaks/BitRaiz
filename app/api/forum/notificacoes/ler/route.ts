import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getForumNotifications } from "@/lib/forum";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  let body: { id?: unknown; all?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const store = await getForumNotifications();

  if (body.all === true) {
    const updated = await store.markAllNotificationsRead(user.id);
    return NextResponse.json(
      { ok: true, updated },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  if (
    typeof body.id === "string" &&
    body.id.length >= 1 &&
    body.id.length <= 128
  ) {
    const result = await store.markNotificationRead(body.id, user.id);
    if (!result.ok) {
      return NextResponse.json(
        { error: "not_found" },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json(
      { ok: true, id: body.id },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { error: "invalid_payload" },
    { status: 400, headers: NO_STORE_HEADERS },
  );
}
