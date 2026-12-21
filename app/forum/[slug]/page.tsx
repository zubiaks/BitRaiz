/**
 * BitRaiz — Página de um tópico do fórum.
 *
 * O tópico em cima, as respostas abaixo. As ações secundárias (silenciar,
 * guardar, editar, moderar) ficam agrupadas num único menu para não poluir
 * a linha de leitura.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getForumThread, getForumThreadReads } from "@/lib/forum";
import { FORUM_CATEGORY_LABELS } from "@/lib/forum/types";
import { userCan } from "@/lib/forum/access";
import { BbCodeRenderer } from "@/components/forum/BbCodeRenderer";
import { AuthorAvatar } from "@/components/forum/AuthorAvatar";
import { ThreadMuteToggle } from "@/components/forum/ThreadMuteToggle";
import { BookmarkToggle } from "@/components/forum/BookmarkToggle";
import ThreadAuthorActions from "@/components/forum/ThreadAuthorActions";
import ForumThreadActions from "@/components/forum/ForumThreadActions";
import { ForumModerationActions } from "@/components/forum/ForumModerationActions";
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
    if (!reply.hidden) return reply;
    if (canModerate) return reply;
    return { ...reply, body: "" };
  });

  const isAuthor = Boolean(user && thread.authorId === user.id);

  return (
    <main className={`container ${styles.page}`}>
      <nav aria-label="Caminho de navegação" className={styles.breadcrumb}>
        <Link href="/forum">← Voltar ao fórum</Link>
      </nav>

      <article className={styles.postCard}>
        <div className={styles.postGrid}>
          <aside className={styles.authorPane}>
            <div className={styles.authorHeader}>
              <AuthorAvatar
                displayName={thread.author}
                role={isAuthor ? (user as { role?: string })?.role : undefined}
                size={64}
              />
              <div>
                <strong>{thread.author}</strong>
                <span>Autor do tópico</span>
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
              <time dateTime={thread.createdAt}>
                {thread.createdAt.slice(0, 10)}
              </time>
            </header>

            <BbCodeRenderer source={thread.body} />

            {thread.labHref ? (
              <p className={styles.actionsWrap}>
                <Link href={thread.labHref}>Abrir laboratório associado</Link>
              </p>
            ) : null}

            <div className={styles.actionsWrap}>
              <ThreadActionGroup
                slug={thread.slug}
                initialResolved={thread.resolved}
                isAuthor={isAuthor}
                canModerate={canModerate}
                thread={{
                  id: thread.id,
                  slug: thread.slug,
                  locked: (thread as { locked?: boolean }).locked,
                }}
                replies={repliesForView}
                user={user}
                threadAuthorId={thread.authorId ?? null}
                editedAt={thread.editedAt ?? null}
                deletedByAuthorAt={thread.deletedByAuthorAt ?? null}
              />
            </div>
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
                className={`${styles.postCard} ${styles.hiddenReply}`}
              >
                <p>Esta resposta foi ocultada pela moderação.</p>
              </article>
            );
          }

          return (
            <article
              key={reply.id}
              id={`reply-${reply.id}`}
              className={styles.replyCard}
              style={{
                borderStyle: isHidden ? "dashed" : "solid",
                opacity: isHidden ? 0.85 : 1,
              }}
            >
              {isHidden && canModerate && (
                <p role="note" className={styles.hiddenNote}>
                  Resposta oculta para utilizadores comuns (visível apenas para
                  moderação).
                </p>
              )}

              <div className={styles.replyMeta}>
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
                <time dateTime={reply.createdAt}>
                  {reply.createdAt.slice(0, 16)}
                </time>
              </div>

              <BbCodeRenderer source={reply.body} />
            </article>
          );
        })}
      </section>
    </main>
  );
}

function ThreadActionGroup({
  slug,
  initialResolved,
  isAuthor,
  canModerate,
  thread,
  replies,
  user,
  threadAuthorId,
  editedAt,
  deletedByAuthorAt,
}: {
  slug: string;
  initialResolved: boolean;
  isAuthor: boolean;
  canModerate: boolean;
  thread: { id: string; slug: string; locked?: boolean };
  replies: Array<{ id: string; hidden?: boolean }>;
  user: { id: string; role?: string } | null;
  threadAuthorId: string | null;
  editedAt: string | null;
  deletedByAuthorAt: string | null;
}) {
  return (
    <div className={styles.actionGroup}>
      <ThreadMuteToggle threadSlug={slug} authenticated={Boolean(user)} />
      <BookmarkToggle threadSlug={slug} authenticated={Boolean(user)} />
      {isAuthor && (
        <ThreadAuthorActions
          threadSlug={slug}
          threadAuthorId={threadAuthorId}
          authenticated={Boolean(user)}
          editedAt={editedAt ?? null}
          deletedByAuthorAt={deletedByAuthorAt ?? null}
        />
      )}
      <ForumThreadActions slug={slug} initialResolved={initialResolved} />
      {canModerate && (
        <ForumModerationActions
          canModerate={canModerate}
          thread={thread}
          replies={replies}
        />
      )}
    </div>
  );
}
