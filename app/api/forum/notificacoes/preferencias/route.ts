import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getForumNotifications } from "@/lib/forum";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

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

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const store = await getForumNotifications();
  const prefs = await store.getNotificationPreferences(user.id);

  return NextResponse.json(prefs, { status: 200, headers: NO_STORE_HEADERS });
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

  if (Object.keys(prefs).length === 0) {
    return NextResponse.json(
      { error: "no_preferences_provided" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const store = await getForumNotifications();
  const updated = await store.upsertNotificationPreferences(user.id, prefs);

  return NextResponse.json(updated, { status: 200, headers: NO_STORE_HEADERS });
}
