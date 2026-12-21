import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getForumThread, getForumThreadReads } from "@/lib/forum";
import { FORUM_CATEGORY_LABELS } from "@/lib/forum/types";
import { userCan } from "@/lib/forum/access";
import { BbCodeRenderer } from "@/components/forum/BbCodeRenderer";
import ForumThreadActions from "@/components/forum/ForumThreadActions";
import { ForumModerationActions } from "@/components/forum/ForumModerationActions";
import { ThreadMuteToggle } from "@/components/forum/ThreadMuteToggle";
import ThreadAuthorActions from "@/components/forum/ThreadAuthorActions";
import { BookmarkToggle } from "@/components/forum/BookmarkToggle";
import { AuthorAvatar } from "@/components/forum/AuthorAvatar";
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

  const user = await currentUser();
  const canModerate = user ? userCan(user, "forum:moderate") : false;

  // Marca o tópico como lido para o selo "Novo".
  if (user) {
    try {
      const store = await getForumThreadReads();
      await store.markThreadRead({
        userId: user.id,
        threadSlug: slug,
        lastReadAt: new Date().toISOString(),
      });
    } catch {
      // Falha silenciosa: marcar como lido não é crítico.
    }
  }

  const repliesForView = thread.replies.map((reply) => {
    if (!reply.hidden) {
      return reply;
    }

    if (canModerate) {
      return reply;
    }

    return { ...reply, body: "" };
  });

  return (
    <main className={`container ${styles.page}`}>
      <nav aria-label="Caminho de navegação" className={styles.breadcrumb}>
        <Link href="/forum">← Voltar ao fórum</Link>
      </nav>

      <article className={styles.postCard}>
        <div className={styles.postGrid}>
          <aside className={styles.authorPane}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                marginBottom: "0.5rem",
              }}
            >
              <AuthorAvatar
                displayName={thread.author}
                role={
                  thread.authorId === user?.id
                    ? (user as { role?: string })?.role
                    : undefined
                }
                size={64}
              />
              <div>
                <strong style={{ display: "block", fontSize: "0.98rem" }}>
                  {thread.author}
                </strong>
                <div>Autor do tópico</div>
              </div>
            </div>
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

        {repliesForView.map((reply) => {
          const isHidden = Boolean(reply.hidden);

          if (isHidden && !canModerate) {
            return (
              <article
                key={reply.id}
                id={`reply-${reply.id}`}
                aria-label="Resposta ocultada pela moderação"
                className={`${styles.postCard} rounded border px-4 py-3 text-sm`}
                style={{ borderStyle: "dashed", opacity: 0.75 }}
              >
                <p className="italic">
                  Esta resposta foi ocultada pela moderação.
                </p>
              </article>
            );
          }

          return (
            <article
              key={reply.id}
              id={`reply-${reply.id}`}
              className="rounded border px-4 py-3"
              style={{
                borderStyle: isHidden ? "dashed" : "solid",
                opacity: isHidden ? 0.85 : 1,
              }}
            >
              {isHidden && canModerate && (
                <p
                  role="note"
                  className="mb-2 rounded border px-2 py-1 text-xs font-medium"
                >
                  Resposta oculta para utilizadores comuns (visível apenas para
                  moderação).
                </p>
              )}

              <div className="mb-2 flex items-center gap-0.5 text-xs opacity-75">
                <AuthorAvatar
                  displayName={reply.author}
                  role={
                    reply.authorId === user?.id
                      ? (user as { role?: string })?.role
                      : undefined
                  }
                  size={28}
                />
                <span>{reply.author}</span>
                <time dateTime={reply.createdAt}>{reply.createdAt}</time>
              </div>

              <BbCodeRenderer source={reply.body} />
            </article>
          );
        })}
      </section>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          flexWrap: "wrap",
        }}
      >
        <ThreadMuteToggle
          threadSlug={thread.slug}
          authenticated={Boolean(user)}
        />
        <BookmarkToggle
          threadSlug={thread.slug}
          authenticated={Boolean(user)}
        />
        <ThreadAuthorActions
          threadSlug={thread.slug}
          threadAuthorId={thread.authorId ?? null}
          authenticated={Boolean(user)}
          editedAt={thread.editedAt ?? null}
          deletedByAuthorAt={thread.deletedByAuthorAt ?? null}
        />
        <ForumModerationActions
          canModerate={canModerate}
          thread={{
            id: thread.id,
            slug: thread.slug,
            locked: (thread as { locked?: boolean }).locked,
          }}
          replies={repliesForView}
        />
      </div>
    </main>
  );
}
