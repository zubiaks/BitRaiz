import Link from "next/link";
import { AuthorAvatar } from "@/components/forum/AuthorAvatar";
import styles from "@/components/forum/Forum.module.css";

const ICON_MAP: Record<string, string> = {
  network: "🌐",
  server: "🖥️",
  cpu: "⚙️",
  code: "💻",
  "git-branch": "🌿",
  flask: "🧪",
  "graduation-cap": "🎓",
  rocket: "🚀",
  briefcase: "💼",
  megaphone: "📢",
};

type CategoryRowProps = {
  category: {
    id: string;
    slug: string;
    name: string;
    description: string;
    icon: string;
    color: string | null;
    threadsCount: number;
    repliesCount: number;
    lastThread: {
      id: string;
      shortId: number | null;
      slug: string;
      title: string;
      author: string;
      createdAt: string;
    } | null;
    lastActivityAt: string | null;
  };
};

function minutesAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return `há ${d} d`;
}

export default function CategoryRow({ category }: CategoryRowProps) {
  const icon = ICON_MAP[category.icon] ?? "📁";

  return (
    <div className={styles.categoryRow}>
      {/* Zona 1: Ícone */}
      <div className={styles.categoryRowIcon}>
        <span aria-hidden="true" style={{ fontSize: "1.1rem" }}>
          {icon}
        </span>
      </div>

      {/* Zona 2: Info da Área */}
      <div className={styles.categoryRowInfo}>
        <div
          className={styles.categoryRowTitleWrap}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          <Link
            href={`/forum/c/${category.slug}`}
            className={styles.categoryRowTitle}
          >
            {category.name}
          </Link>
          {category.color && (
            <span
              className={styles.categoryRowColorDot}
              style={{ background: category.color }}
              aria-hidden="true"
            />
          )}
        </div>
        <p className={styles.categoryRowDesc}>{category.description}</p>
      </div>

      {/* Zona 3: Métricas */}
      <div className={styles.categoryRowMetrics}>
        <div className={styles.categoryRowMetric}>
          <strong>{category.threadsCount}</strong>
          <span>Tópicos</span>
        </div>
        <div className={styles.categoryRowMetric}>
          <strong>{category.repliesCount}</strong>
          <span>Mensagens</span>
        </div>
      </div>

      {/* Zona 4: Última Atividade */}
      <div className={styles.categoryRowLast}>
        {category.lastThread ? (
          <>
            <AuthorAvatar displayName={category.lastThread.author} size={28} />
            <div className={styles.categoryRowLastInfo}>
              <Link
                href={`/forum/t/${category.lastThread.shortId ?? 0}-${category.lastThread.slug}`}
                className={styles.categoryRowLastTitle}
              >
                {category.lastThread.title}
              </Link>
              <span className={styles.categoryRowLastMeta}>
                <span
                  className={styles.categoryRowLastAuthor}
                  style={category.color ? { color: category.color } : undefined}
                >
                  {category.lastThread.author}
                </span>
                {category.lastActivityAt && (
                  <> · {minutesAgo(category.lastActivityAt)}</>
                )}
              </span>
            </div>
          </>
        ) : (
          <span className={styles.categoryRowEmpty}>Sem tópicos ainda</span>
        )}
      </div>
    </div>
  );
}
