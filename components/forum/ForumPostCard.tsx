"use client";

import Link from "next/link";
import MarkdownRenderer from "@/components/forum/MarkdownRenderer";
import { AuthorAvatar } from "@/components/forum/AuthorAvatar";
import QuoteButton from "@/components/forum/QuoteButton";
import PostModActions from "@/components/forum/PostModActions";
import styles from "@/components/forum/Forum.module.css";

export type AuthorMeta = {
  id: string;
  handle?: string | null;
  displayName: string;
  avatarUrl: string | null;
  role: string | null;
  createdAt: string | null;
  signature: string | null;
  postsCount: number;
  solutionsCount: number;
  karma?: number;
  rank?: string | null;
};

type ForumPostCardProps = {
  post: {
    id: string;
    author: string;
    authorId: string | null;
    body: string;
    createdAt: string;
    editedAt: string | null;
    deletedByAuthorAt: string | null;
    hidden: boolean;
  };
  authorMeta: AuthorMeta | null;
  sequentialNumber: number;
  isSolution: boolean;
  thread: {
    shortId: number | null;
    slug: string;
    solutionReplyId: string | null;
    authorId: string | null;
    isLocked: boolean;
  };
  canToggleSolution: boolean;
  isOriginal: boolean;
  currentUserRole?: string | null;
  isMod?: boolean;
  isLoggedIn: boolean;
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  const months = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ];
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year} às ${h}:${m}`;
}

function formatSince(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const months = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ];
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

function roleLabel(role: string | null): string | null {
  if (!role) return null;
  const r = role.toLowerCase();
  if (r === "admin") return "Admin";
  if (r === "moderator") return "Moderador";
  return null;
}

export default function ForumPostCard({
  post,
  authorMeta,
  sequentialNumber,
  isSolution,
  thread,
  canToggleSolution,
  isOriginal,
  currentUserRole,
  isMod,
  isLoggedIn,
}: ForumPostCardProps) {
  const displayName = authorMeta?.displayName ?? post.author;
  const avatarUrl = authorMeta?.avatarUrl ?? null;
  const isOwnPost = post.authorId !== null && post.authorId === authorMeta?.id;
  const role = (isOwnPost ? currentUserRole : authorMeta?.role) ?? null;
  const roleBadge = roleLabel(role);
  const isAuthor = post.authorId === thread.authorId;

  return (
    <article
      id={`post-${post.id}`}
      className={`${styles.replyCard} ${styles.postCard} ${isSolution ? styles.isSolution : ""}`}
    >
      {/* Coluna Esquerda: Perfil do Autor */}
      <div className={styles.postAuthorCol}>
        <AuthorAvatar
          displayName={displayName}
          size={176}
          role={role ?? undefined}
          rank={authorMeta?.rank ?? undefined}
          karma={authorMeta?.karma}
          src={avatarUrl}
        />
        <div className={styles.postAuthorName}>
          {authorMeta?.handle ? (
            <Link href={`/u/${authorMeta.handle}`}>{displayName}</Link>
          ) : (
            displayName
          )}
        </div>
        {roleBadge && (
          <span
            className={styles.postRoleBadge}
            data-role={role?.toLowerCase()}
          >
            {roleBadge}
          </span>
        )}
        <div className={styles.postAuthorStats}>
          <div className={`${styles.postAuthorStat} ${styles.postAuthorStatKarma}`}>
            <span>Karma</span>
            <strong>★ {authorMeta?.karma ?? 0}</strong>
          </div>
          <div className={styles.postAuthorStat}>
            <span>Mensagens</span>
            <strong>{authorMeta?.postsCount ?? "—"}</strong>
          </div>
          <div className={styles.postAuthorStat}>
            <span>Soluções</span>
            <strong>{authorMeta?.solutionsCount ?? "—"}</strong>
          </div>
          <div className={styles.postAuthorStat}>
            <span>Desde</span>
            <strong>{formatSince(authorMeta?.createdAt ?? null)}</strong>
          </div>
        </div>
      </div>

      {/* Coluna Direita: Conteúdo */}
      <div className={styles.postContentCol}>
        {/* Cabeçalho do Post */}
        <div className={styles.postHeader}>
          <div className={styles.postMetaLeft}>
            <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
            {post.editedAt && (
              <span className={styles.postEdited}>
                (editado {formatDate(post.editedAt)})
              </span>
            )}
          </div>
          <div className={styles.postMetaRight}>
            {isSolution && (
              <span
                className={styles.badge}
                style={{ borderColor: "#22c55e", color: "#22c55e" }}
              >
                ✓ Solução
              </span>
            )}
            <button
              type="button"
              className={styles.postNumber}
              title="Copiar link para este post"
              onClick={() => {
                const url = `${window.location.origin}${window.location.pathname}#post-${post.id}`;
                navigator.clipboard.writeText(url).catch(() => {});
              }}
            >
              #{sequentialNumber}
            </button>
          </div>
        </div>

        {/* Corpo */}
        <div className={styles.postBody}>
          {post.deletedByAuthorAt ? (
            <p className={styles.postDeleted}>[Mensagem removida pelo autor]</p>
          ) : post.hidden ? (
            <p className={styles.postHidden}>
              [Mensagem oculta pela moderação]
            </p>
          ) : (
            <MarkdownRenderer source={post.body} />
          )}
        </div>

        {/* Assinatura */}
        {authorMeta?.signature && (
          <div className={styles.postSignature}>{authorMeta.signature}</div>
        )}

        {/* Barra de Ações */}
        <div className={styles.postActionsBar}>
          <QuoteButton
            author={displayName}
            content={post.body}
            isLoggedIn={isLoggedIn}
          />
          {canToggleSolution && !isOriginal && !thread.solutionReplyId && (
            <form
              action={`/api/forum/${thread.slug}/solution`}
              method="POST"
              style={{ display: "inline" }}
            >
              <input type="hidden" name="postId" value={post.id} />
              <button type="submit" className={styles.btn}>
                ✓ Marcar solução
              </button>
            </form>
          )}
          {canToggleSolution && isSolution && (
            <form
              action={`/api/forum/${thread.slug}/solution`}
              method="POST"
              style={{ display: "inline" }}
            >
              <input type="hidden" name="postId" value="" />
              <button type="submit" className={styles.btn}>
                Desmarcar solução
              </button>
            </form>
          )}
          {isMod && (
            <PostModActions
              slug={thread.slug}
              replyId={post.id}
              isHidden={post.hidden}
              isAuthorPost={isAuthor}
            />
          )}
        </div>
      </div>
    </article>
  );
}
