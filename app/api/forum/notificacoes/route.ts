import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getForumNotifications } from "@/lib/forum";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { searchParams } = new URL(request.url);
  const unreadOnly = searchParams.get("unreadOnly") === "true";
  const rawLimit = Number(searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 50)
    : 20;

  const store = await getForumNotifications();
  const { notifications } = await store.listNotifications({
    userId: user.id,
    unreadOnly,
    limit,
  });
  const unreadCount = await store.unreadCount(user.id);

  return NextResponse.json(
    { notifications, unreadCount },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
