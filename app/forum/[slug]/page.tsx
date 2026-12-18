// app/forum/[slug]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { getForumThread } from "@/lib/forum";
import { FORUM_CATEGORY_LABELS } from "@/lib/forum/types";
import ForumThreadActions from "@/components/forum/ForumThreadActions";

export const dynamic = "force-dynamic";

export default async function ForumThreadPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const thread = await getForumThread(slug);
  if (!thread) notFound();

  return (
    <main className="container" style={{ paddingBlock: "2rem" }}>
      <p>
        <Link href="/forum">← Voltar ao fórum</Link>
      </p>
      <article
        style={{
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
          padding: "1.25rem",
        }}
      >
        <small>
          {FORUM_CATEGORY_LABELS[thread.category]} · Por {thread.author} ·{" "}
          {thread.createdAt.slice(0, 10)} ·{" "}
          {thread.resolved ? "Resolvido" : "Aberto"}
        </small>
        <h1 style={{ marginTop: "0.4rem" }}>{thread.title}</h1>
        <p style={{ whiteSpace: "pre-wrap" }}>{thread.body}</p>
        {thread.labHref ? (
          <p>
            <Link href={thread.labHref}>Abrir laboratório associado</Link>
          </p>
        ) : null}
        <ForumThreadActions
          slug={thread.slug}
          initialResolved={thread.resolved}
        />
      </article>

      <section style={{ marginTop: "1.5rem", display: "grid", gap: "0.75rem" }}>
        <h2>Respostas ({thread.replies.length})</h2>
        {thread.replies.map((reply) => (
          <div
            key={reply.id}
            style={{
              border: "1px solid var(--border-soft)",
              borderRadius: "var(--radius-sm)",
              padding: "0.9rem",
            }}
          >
            <small>
              {reply.author} · {reply.createdAt.slice(0, 10)}
            </small>
            <p style={{ margin: "0.35rem 0 0", whiteSpace: "pre-wrap" }}>
              {reply.body}
            </p>
          </div>
        ))}
      </section>
    </main>
  );
}
