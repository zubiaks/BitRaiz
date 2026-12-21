import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getActivityMentions } from "@/lib/activity";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { id } = await params;
  if (!id || typeof id !== "string" || id.length < 1) {
    return NextResponse.json(
      { error: "invalid_id" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const store = await getActivityMentions();
  const result = await store.dismissMention(id, user.id);

  if (!result.ok) {
    return NextResponse.json(
      { error: "not_found" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const unreadCount = await store.unreadCount(user.id);
  return NextResponse.json(
    { ok: true, unreadCount },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
