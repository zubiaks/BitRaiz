import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser, getAuthStore } from "@/lib/auth";
import {
  resolveDisplayRank,
  resolveRoleFromEnv,
} from "@/lib/auth/permissions";
import { getThreadByShortId, listThreadReplies } from "@/lib/forum";
import { getPostgresDialect } from "@/lib/db/postgres";
import { getComposerTaxonomy } from "@/lib/forum/queries";
import { FORUM_CATEGORY_INFOS } from "@/lib/forum/types";
import { userCan } from "@/lib/forum/access";
import ForumReplyForm from "@/components/forum/ForumReplyForm";
import NewRepliesButton from "@/components/forum/NewRepliesButton";
import SolutionBanner from "@/components/forum/SolutionBanner";
import ThreadModerationBar from "@/components/forum/ThreadModerationBar";
import ThreadEditInline from "@/components/forum/ThreadEditInline";
import ForumPostCard, {
  type AuthorMeta,
} from "@/components/forum/ForumPostCard";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function minutesAgo(createdAt: string, editedAt: string): string | null {
  const created = new Date(createdAt).getTime();
  const edited = new Date(editedAt).getTime();
  const graceMs = 3 * 60 * 1000;
  if (edited - created <= graceMs) return null;
  const diffMin = Math.round((edited - created) / 60000);
  return `editado há ${diffMin} min`;
}

export default async function ForumThreadShortIdPage({
  params,
  searchParams,
}: {
  params: Promise<{ shortId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { shortId: rawShortId } = await params;
  const { page: pageParam } = await searchParams;

  const match = /^(\d+)(-.+)?$/.exec(rawShortId);
  if (!match) notFound();
  const shortId = parseInt(match[1], 10);

  const thread = await getThreadByShortId(shortId);
  if (!thread) notFound();

  // Conta uma visualização no tópico (não bloqueia o render).
  void getPostgresDialect()
    .then((db) =>
      db.query(
        `update forum_threads set views_count = views_count + 1 where id = $1`,
        [thread.id],
      ),
    )
    .catch(() => {});

  const urlSlug = rawShortId.slice(String(shortId).length);
  if (urlSlug && urlSlug !== `-${thread.slug}`) {
    redirect(`/forum/t/${shortId}-${thread.slug}`);
  }

  const user = await currentUser();
  const info = FORUM_CATEGORY_INFOS[thread.category];
  const isAuthor = Boolean(user && thread.authorId === user.id);
  const isMod = user ? userCan(user, "forum:moderate") : false;
  const canToggleSolution = (isAuthor || isMod) && !thread.linkedLabSlug;

  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const pageSize = 20;
  const { replies, total, totalPages } = await listThreadReplies(thread.id, {
    page,
    pageSize,
  });

  // Metadados dos autores (avatar, papel, contagem, data de entrada, rank).
  const authorMetaById = new Map<string, AuthorMeta>();
  const authorIds = new Set<string>();
  if (thread.authorId) authorIds.add(thread.authorId);
  for (const reply of replies)
    if (reply.authorId) authorIds.add(reply.authorId);

  // Contar mensagens e soluções por autor a partir dos dados completos do tópico.
  const postCounts = new Map<string, number>();
  const solutionCounts = new Map<string, number>();
  if (thread.authorId) {
    postCounts.set(thread.authorId, (postCounts.get(thread.authorId) ?? 0) + 1);
  }
  for (const reply of thread.replies ?? []) {
    if (reply.authorId) {
      postCounts.set(reply.authorId, (postCounts.get(reply.authorId) ?? 0) + 1);
      if (thread.solutionReplyId === reply.id && reply.authorId) {
        solutionCounts.set(
          reply.authorId,
          (solutionCounts.get(reply.authorId) ?? 0) + 1,
        );
      }
    }
  }

  const authStore = await getAuthStore();
  for (const id of authorIds) {
    const stored = await authStore.findUserById(id).catch(() => null);
    if (stored) {
      const karma = stored.karma ?? 0;
      authorMetaById.set(id, {
        id: stored.id,
        handle: stored.handle ?? null,
        displayName: stored.displayName ?? stored.handle ?? "Membro",
        avatarUrl: stored.avatarUrl ?? null,
        role: stored.role ?? null,
        createdAt: stored.createdAt ?? null,
        signature: stored.signature ?? null,
        postsCount: postCounts.get(id) ?? 0,
        solutionsCount: solutionCounts.get(id) ?? 0,
        karma,
        rank: resolveDisplayRank(stored.role, stored.rank, karma),
      });
    }
  }

  // Calcular posição da solução para deep link
  const threadEditedAgo = thread.editedAt
    ? minutesAgo(thread.createdAt, thread.editedAt)
    : null;

  const modTaxonomy = isMod ? await getComposerTaxonomy(true) : null;
  void modTaxonomy;

  return (
    <main className={`container ${styles.page}`}>
      {/* Breadcrumbs */}
      <nav aria-label="Caminho de navegação" className={styles.breadcrumb}>
        <Link href={`/forum/c/${thread.category}`}>← {info.label}</Link>{" "}
        <span aria-hidden="true">·</span>
        <Link href="/forum">Fórum</Link>
      </nav>

      {/* Banner de contexto do laboratório */}
      {thread.linkedLabSlug && (
        <section
          className={styles.labContextBanner}
          aria-label="Contexto do laboratório"
        >
          <Link
            href={`/laboratorios/${thread.linkedLabSlug}`}
            className={styles.labContextLink}
          >
            ← Voltar ao Laboratório
          </Link>
          <span aria-hidden="true">·</span>
          <span className={styles.labContextLabel}>
            Tópico oficial de dúvidas deste laboratório
          </span>
        </section>
      )}

      {/* Cabeçalho do Tópico */}
      <div className={styles.threadLayout}>
        <article className={styles.threadCard}>
          <header className={styles.threadHeader}>
            <div>
              <h1 className={styles.threadTitleBig}>{thread.title}</h1>
              <div className={styles.threadMetaBar}>
                {thread.solutionReplyId && (
                  <span style={{ color: "#22c55e" }}>✓ Resolvido</span>
                )}
                {thread.locked && (
                  <span style={{ color: "#f59e0b" }}>🔒 Trancado</span>
                )}
                <span>Por {thread.author}</span>
                <span>{thread.createdAt.slice(0, 10)}</span>
                {threadEditedAgo && <span>{threadEditedAgo}</span>}
                <span>{total} respostas</span>
              </div>
            </div>
            {canToggleSolution && (
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {thread.locked ? (
                  <span className={styles.badge}>Trancado</span>
                ) : null}
              </div>
            )}
          </header>

          {isMod && (
            <ThreadModerationBar
              slug={thread.slug}
              isPinned={Boolean(thread.pinned)}
              isLocked={Boolean(thread.locked)}
            />
          )}

          {/* Post Original (#1) — apenas na Página 1 */}
          {page === 1 && (
            <>
              <ForumPostCard
                post={{
                  id: thread.id,
                  author: thread.author ?? "",
                  authorId: thread.authorId ?? null,
                  body: thread.body,
                  createdAt: thread.createdAt,
                  editedAt: thread.editedAt ?? null,
                  deletedByAuthorAt: thread.deletedByAuthorAt ?? null,
                  hidden: false,
                }}
                authorMeta={
                  thread.authorId
                    ? (authorMetaById.get(thread.authorId) ?? null)
                    : null
                }
                sequentialNumber={1}
                isSolution={false}
                thread={{
                  shortId: thread.shortId ?? null,
                  slug: thread.slug,
                  solutionReplyId: thread.solutionReplyId ?? null,
                  authorId: thread.authorId ?? null,
                  isLocked: thread.locked ?? false,
                }}
                canToggleSolution={canToggleSolution}
                isOriginal
                currentUserRole={
                  user ? resolveRoleFromEnv(user.handle, "member") : null
                }
                isMod={isMod}
                isLoggedIn={Boolean(user)}
              />
              {(isAuthor || isMod) && (
                <ThreadEditInline
                  slug={thread.slug}
                  initialTitle={thread.title}
                  initialBody={thread.body}
                />
              )}
              {isMod && (
                <ThreadModerationBar
                  slug={thread.slug}
                  isPinned={Boolean(thread.pinned)}
                  isLocked={Boolean(thread.locked)}
                />
              )}
            </>
          )}
        </article>
      </div>

      {/* Caixa de Destaque da Solução */}
      {thread.solutionReplyId && page === 1 && (
        <SolutionBanner
          thread={{
            solutionReplyId: thread.solutionReplyId,
            author: thread.author,
            title: thread.title,
            slug: thread.slug,
          }}
          replies={thread.replies}
          shortId={shortId}
          pageSize={pageSize}
        />
      )}

      {/* Lista de Respostas */}
      <section className={styles.repliesSection}>
        <div className={styles.repliesHead}>
          <span>Respostas ({total})</span>
          <NewRepliesButton
            slug={thread.slug}
            page={page}
            pageSize={pageSize}
            total={total}
          />
        </div>

        {total === 0 ? (
          <p className={styles.emptyState}>
            Ainda não há respostas. Seja o primeiro a responder.
          </p>
        ) : (
          <>
            {replies.map((reply, idx) => {
              const sequentialNumber = (page - 1) * pageSize + idx + 2;
              const isSolution = reply.id === thread.solutionReplyId;
              return (
                <ForumPostCard
                  key={reply.id}
                  post={{
                    id: reply.id,
                    author: reply.author,
                    authorId: reply.authorId ?? null,
                    body: reply.body,
                    createdAt: reply.createdAt,
                    editedAt: reply.editedAt ?? null,
                    deletedByAuthorAt: reply.deletedByAuthorAt ?? null,
                    hidden: reply.hidden ?? false,
                  }}
                  authorMeta={
                    reply.authorId
                      ? (authorMetaById.get(reply.authorId) ?? null)
                      : null
                  }
                  sequentialNumber={sequentialNumber}
                  isSolution={isSolution}
                  thread={{
                    shortId: thread.shortId ?? null,
                    slug: thread.slug,
                    solutionReplyId: thread.solutionReplyId ?? null,
                    authorId: thread.authorId ?? null,
                    isLocked: thread.locked ?? false,
                  }}
                  canToggleSolution={canToggleSolution}
                  isOriginal={false}
                  currentUserRole={
                    user ? resolveRoleFromEnv(user.handle, "member") : null
                  }
                  isMod={isMod}
                  isLoggedIn={Boolean(user)}
                />
              );
            })}
          </>
        )}

        {/* Paginação */}
        {totalPages > 1 && (
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              marginTop: "1rem",
              justifyContent: "center",
            }}
          >
            {page > 1 && (
              <a
                href={`/forum/t/${shortId}-${thread.slug}?page=${page - 1}`}
                className={styles.btn}
              >
                Anterior
              </a>
            )}
            <span style={{ fontSize: "0.8rem", opacity: 0.7 }}>
              Página {page} de {totalPages}
            </span>
            {page < totalPages && (
              <a
                href={`/forum/t/${shortId}-${thread.slug}?page=${page + 1}`}
                className={styles.btn}
              >
                Próxima
              </a>
            )}
          </div>
        )}
      </section>

      {/* Caixa de Resposta ou Aviso de Trancado */}
      {thread.locked && !isMod ? (
        <section className={styles.composerBox} aria-label="Tópico trancado">
          <p className={styles.composerTitle}>Tópico trancado</p>
          <p>Este tópico está trancado e não aceita novas respostas.</p>
        </section>
      ) : user ? (
        <ForumReplyForm slug={thread.slug} />
      ) : (
        <section className={styles.composerBox} aria-label="Iniciar sessão">
          <p className={styles.composerTitle}>Inicia sessão para responder</p>
          <p>
            Não tens sessão aberta. Podes ler o tópico, mas responder requer
            entrar na conta.
          </p>
          <div style={{ marginTop: "0.75rem" }}>
            <Link href="/entrar" className={styles.btnPrimary}>
              Entrar
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
