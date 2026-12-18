// app/forum/page.tsx
import Link from "next/link";
import { getForumThreads } from "@/lib/forum";
import {
  FORUM_CATEGORIES,
  FORUM_CATEGORY_LABELS,
  isForumCategory,
} from "@/lib/forum/types";
import ForumComposer from "@/components/forum/ForumComposer";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ categoria?: string; q?: string; abertos?: string }>;
};

export default async function ForumPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const activeCategory = isForumCategory(params.categoria)
    ? params.categoria
    : undefined;
  const onlyOpen = params.abertos === "1";
  const q = params.q?.trim() ?? "";

  const threads = await getForumThreads({
    category: activeCategory,
    q,
    onlyOpen,
  });

  return (
    <main className="container" style={{ paddingBlock: "2rem" }}>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1>Fórum da Turma — CET de Redes</h1>
        <p>
          Dúvidas de aula, notas de VLAN/DNS, comandos Linux e resolução de
          laboratórios.
        </p>
      </header>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "1.5rem",
        }}
      >
        <Link href="/forum">Todos</Link>
        {FORUM_CATEGORIES.map((cat) => (
          <Link key={cat} href={`/forum?categoria=${cat}`}>
            {FORUM_CATEGORY_LABELS[cat]}
          </Link>
        ))}
        <Link
          href={
            activeCategory
              ? `/forum?categoria=${activeCategory}&abertos=1`
              : "/forum?abertos=1"
          }
        >
          Apenas abertos
        </Link>
      </div>

      <ForumComposer defaultCategory={activeCategory ?? "redes"} />

      <section style={{ marginTop: "2rem", display: "grid", gap: "1rem" }}>
        {threads.length === 0 ? (
          <p>Ainda não há tópicos neste filtro.</p>
        ) : (
          threads.map((thread) => (
            <article
              key={thread.id}
              style={{
                border: "1px solid var(--border)",
                borderRadius: "var(--radius)",
                padding: "1rem",
              }}
            >
              <div
                style={{ display: "flex", gap: "0.5rem", fontSize: "0.85rem" }}
              >
                <strong>{FORUM_CATEGORY_LABELS[thread.category]}</strong>
                <span>· {thread.resolved ? "Resolvido" : "Aberto"}</span>
                <span>· {thread.replies.length} respostas</span>
              </div>
              <h2 style={{ margin: "0.4rem 0" }}>
                <Link href={`/forum/${encodeURIComponent(thread.slug)}`}>
                  {thread.title}
                </Link>
              </h2>
              <p style={{ margin: 0 }}>{thread.body}</p>
              <small>
                Por {thread.author} · {thread.createdAt.slice(0, 10)}
                {thread.labHref ? (
                  <>
                    {" "}
                    · <Link href={thread.labHref}>Ver laboratório</Link>
                  </>
                ) : null}
              </small>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
