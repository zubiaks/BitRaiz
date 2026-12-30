import Link from "next/link";
import type { CategoryThreadRow } from "@/lib/forum/queries";
import styles from "@/components/forum/Forum.module.css";

function relTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return `há ${d} d`;
}

export default function ThreadRow({ thread }: { thread: CategoryThreadRow }) {
  const totalPages =
    thread.repliesCount > 20 ? Math.ceil(thread.repliesCount / 20) : 1;
  const inlinePages =
    totalPages > 1 && totalPages <= 6
      ? Array.from({ length: totalPages }, (_, i) => i + 1)
      : [];

  return (
    <div className={styles.threadRow}>
      <div className={styles.threadMain}>
        <div className={styles.threadIndicators}>
          {thread.isPinned && <span title="Fixado">📌</span>}
          {thread.isLocked && <span title="Bloqueado">🔒</span>}
        </div>
        <div className={styles.threadTitleBlock}>
          <div className={styles.threadBadges}>
            {thread.prefixLabel && (
              <span
                className={styles.prefixBadge}
                style={{
                  color: `var(--${thread.prefixColorToken ?? "muted-foreground"})`,
                }}
              >
                [{thread.prefixLabel}]
              </span>
            )}
            {thread.resolved && (
              <span className={styles.resolvedBadge}>✓ Resolvido</span>
            )}
          </div>
          <Link
            href={`/forum/t/${thread.shortId ?? thread.id}`}
            className={styles.threadTitle}
          >
            {thread.title}
          </Link>
          {inlinePages.length > 0 && (
            <span className={styles.inlinePages}>
              {inlinePages.map((p) => (
                <Link
                  key={p}
                  href={`/forum/t/${thread.shortId ?? thread.id}?page=${p}`}
                >
                  {p}
                </Link>
              ))}
            </span>
          )}
          <div className={styles.threadSub}>
            Por {thread.authorName} · {relTime(thread.createdAt)}
          </div>
        </div>
      </div>
      <div className={styles.threadMetric}>
        <span className={styles.tabular}>{thread.repliesCount}</span>
      </div>
      <div className={styles.threadMetric}>
        <span className={styles.tabular}>{thread.viewsCount}</span>
      </div>
      <div className={styles.threadLast}>
        <strong>{thread.lastAuthorName ?? thread.authorName}</strong>
        <span>{relTime(thread.lastActivityAt ?? thread.updatedAt)}</span>
      </div>
    </div>
  );
}
