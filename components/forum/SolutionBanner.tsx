import Link from "next/link";
import MarkdownRenderer from "@/components/forum/MarkdownRenderer";
import { AuthorAvatar } from "@/components/forum/AuthorAvatar";
import styles from "@/components/forum/Forum.module.css";

type SolutionBannerProps = {
  thread: {
    solutionReplyId: string | null;
    author: string;
    title: string;
    slug: string;
  };
  replies: Array<{
    id: string;
    author: string;
    body: string;
    createdAt: string;
  }>;
  shortId: number;
  pageSize: number;
};

export default function SolutionBanner({
  thread,
  replies,
  shortId,
  pageSize,
}: SolutionBannerProps) {
  const solutionId = thread.solutionReplyId;
  if (!solutionId) return null;

  const solutionIndex = replies.findIndex((r) => r.id === solutionId);
  if (solutionIndex === -1) return null;

  const position = solutionIndex + 1;
  const page = Math.max(1, Math.ceil(position / pageSize));
  const solution = replies[solutionIndex];

  const isThreadAuthor = thread.author === solution.author;

  return (
    <section
      className={styles.solutionBanner}
      aria-labelledby="solution-banner-heading"
    >
      <h2 id="solution-banner-heading" className={styles.solutionBannerTitle}>
        Solu\u00e7\u00e3o aceite
      </h2>
      <div className={styles.solutionBannerHeader}>
        <AuthorAvatar
          displayName={solution.author}
          size={32}
          role={isThreadAuthor ? "member" : undefined}
        />
        <div className={styles.solutionBannerInfo}>
          <span className={styles.solutionBannerBy}>
            {isThreadAuthor
              ? "Resposta do autor do tópico"
              : "Aceite por " + thread.author}
          </span>
          <span className={styles.solutionBannerAuthor}>{solution.author}</span>
        </div>
      </div>
      <div className={styles.solutionBannerBody}>
        <MarkdownRenderer source={solution.body} />
      </div>
      <div className={styles.solutionBannerFooter}>
        <Link
          href={`/forum/t/${shortId}-${thread.slug}?page=${page}#post-${solutionId}`}
          className={styles.solutionBannerLink}
        >
          Ver no contexto da discuss\u00e3o
        </Link>
        <time
          dateTime={solution.createdAt}
          className={styles.solutionBannerTime}
        >
          {solution.createdAt.slice(0, 16).replace("T", " ")}
        </time>
      </div>
    </section>
  );
}
