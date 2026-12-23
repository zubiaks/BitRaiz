import { searchForumThreads } from "@/lib/forum/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const limitParam = Number(url.searchParams.get("limit") ?? "5");
  const limit = Number.isFinite(limitParam)
    ? Math.min(10, Math.max(1, Math.trunc(limitParam)))
    : 5;

  if (q.length < 2) {
    return Response.json({ items: [], total: 0 });
  }

  const results = await searchForumThreads(q, {
    category: url.searchParams.get("category") ?? null,
    prefix: url.searchParams.get("prefix") ?? null,
    resolvedOnly: url.searchParams.get("resolved") === "1",
    page: 1,
    pageSize: limit,
  });

  return Response.json({
    items: results.threads.map((t) => ({
      id: t.id,
      shortId: t.shortId,
      slug: t.slug,
      title: t.title,
    })),
    total: results.total,
  });
}
