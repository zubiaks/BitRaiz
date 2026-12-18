import Link from "next/link";
import { notFound } from "next/navigation";
import { getForumThread } from "@/lib/forum";
import { FORUM_CATEGORY_LABELS } from "@/lib/forum/types";
import { BbCodeRenderer } from "@/components/forum/BbCodeRenderer";
import ForumThreadActions from "@/components/forum/ForumThreadActions";
import styles from "@/components/forum/Forum.module.css";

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
    <main className={`container ${styles.page}`}>
      <nav aria-label="Caminho de navegação" className={styles.breadcrumb}>
        <Link href="/forum">← Voltar ao fórum</Link>
      </nav>

      <article className={styles.postCard}>
        <div className={styles.postGrid}>
          <aside className={styles.authorPane}>
            <strong>{thread.author}</strong>
            <div>Autor do tópico</div>
            <div className={styles.tags}>
              <span className={styles.badge}>
                {FORUM_CATEGORY_LABELS[thread.category]}
              </span>
              <span
                className={`${styles.badge} ${thread.resolved ? "" : styles.badgeOpen}`}
              >
                {thread.resolved ? "Resolvido" : "Aberto"}
              </span>
            </div>
          </aside>

          <div className={styles.postBody}>
            <header className={styles.postHeader}>
              <h1 className={styles.threadTitle}>{thread.title}</h1>
              <span>{thread.createdAt.slice(0, 10)}</span>
            </header>

            <BbCodeRenderer source={thread.body} />

            {thread.labHref ? (
              <p className={styles.actionsWrap}>
                <Link href={thread.labHref}>Abrir laboratório associado</Link>
              </p>
            ) : null}

            <ForumThreadActions
              slug={thread.slug}
              initialResolved={thread.resolved}
            />
          </div>
        </div>
      </article>

      <section className={styles.repliesSection} aria-label="Respostas">
        <h2>Respostas ({thread.replies.length})</h2>

        {thread.replies.map((reply, index) => (
          <article key={reply.id} className={styles.postCard}>
            <div className={styles.postGrid}>
              <aside className={styles.authorPane}>
                <strong>{reply.author}</strong>
                <span>Membro da turma</span>
              </aside>

              <div className={styles.postBody}>
                <header className={styles.postHeader}>
                  <span>Resposta #{index + 1}</span>
                  <span>{reply.createdAt.slice(0, 10)}</span>
                </header>
                <BbCodeRenderer source={reply.body} />
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
