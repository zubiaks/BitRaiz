import Link from "next/link";
import { AuthorAvatar } from "@/components/forum/AuthorAvatar";
import styles from "@/components/forum/Forum.module.css";

type ForumSidebarProps = {
  latestThreads: Array<{
    id: string;
    shortId: number | null;
    slug: string;
    title: string;
    prefix: string | null;
    categoryName: string;
    categorySlug: string;
    author: string;
    updatedAt: string;
  }>;
  stats: {
    totalThreads: number;
    totalReplies: number;
    totalMembers: number;
    latestMember: { handle: string; displayName: string } | null;
  };
};

function minutesAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  return `${d} d`;
}

export default function ForumSidebar({
  latestThreads,
  stats,
}: ForumSidebarProps) {
  return (
    <aside className={styles.forumSidebar}>
      {/* CTA */}
      <Link href="/forum/novo" className={styles.forumSidebarCta}>
        + Novo Tópico
      </Link>

      {/* Pesquisa rápida */}
      <form
        action="/forum/pesquisa"
        method="get"
        className={styles.forumSidebarSearch}
        role="search"
      >
        <input
          type="search"
          name="q"
          placeholder="Pesquisar o fórum…"
          className={styles.input}
          aria-label="Pesquisar no fórum"
        />
        <button type="submit" className={styles.btn}>
          Pesquisar
        </button>
      </form>

      {/* Atividade Recente */}
      <section className={styles.forumSidebarBlock}>
        <h3 className={styles.forumSidebarTitle}>Atividade Recente</h3>
        <ul className={styles.forumSidebarList}>
          {latestThreads.length === 0 ? (
            <li className={styles.forumSidebarEmpty}>Sem atividade recente.</li>
          ) : (
            latestThreads.map((t) => (
              <li key={t.id} className={styles.forumSidebarItem}>
                <Link
                  href={`/forum/t/${t.shortId ?? 0}-${t.slug}`}
                  className={styles.forumSidebarThreadLink}
                >
                  {t.prefix && (
                    <span className={styles.forumSidebarPrefix}>
                      {t.prefix}
                    </span>
                  )}
                  {t.title}
                </Link>
                <span className={styles.forumSidebarMeta}>
                  {t.categoryName} · há {minutesAgo(t.updatedAt)}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>

      {/* Estatísticas */}
      <section className={styles.forumSidebarBlock}>
        <h3 className={styles.forumSidebarTitle}>Estatísticas da Comunidade</h3>
        <div className={styles.forumSidebarStats}>
          <div className={styles.forumSidebarStat}>
            <strong>{stats.totalThreads}</strong>
            <span>Tópicos</span>
          </div>
          <div className={styles.forumSidebarStat}>
            <strong>{stats.totalReplies}</strong>
            <span>Mensagens</span>
          </div>
          <div className={styles.forumSidebarStat}>
            <strong>{stats.totalMembers}</strong>
            <span>Membros</span>
          </div>
          <div className={styles.forumSidebarStat}>
            <strong>{stats.latestMember?.displayName ?? "—"}</strong>
            <span>Último membro</span>
          </div>
        </div>
      </section>
    </aside>
  );
}
