import Link from "next/link";
import { getForumThreads } from "@/lib/forum";
import { bbcodeToPlainText } from "@/lib/forum/bbcode";
import {
  FORUM_CATEGORIES,
  FORUM_CATEGORY_LABELS,
  isForumCategory,
} from "@/lib/forum/types";
import ForumComposer from "@/components/forum/ForumComposer";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ categoria?: string; q?: string; abertos?: string }>;
};

function buildForumHref(params: {
  categoria?: string;
  q?: string;
  abertos?: boolean;
}) {
  const sp = new URLSearchParams();
  if (params.categoria) sp.set("categoria", params.categoria);
  if (params.q) sp.set("q", params.q);
  if (params.abertos) sp.set("abertos", "1");
  const query = sp.toString();
  return query ? `/forum?${query}` : "/forum";
}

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

  const resolvedCount = threads.filter((t) => t.resolved).length;
  const repliesCount = threads.reduce((acc, t) => acc + t.replies.length, 0);

  return (
    <main className={`container ${styles.page}`}>
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>Comunidade técnica</p>
          <h1 className={styles.title}>Fórum da Turma — CET de Redes</h1>
          <p className={styles.subtitle}>
            Dúvidas de aula, notas de VLAN/DNS, comandos Linux e resolução de
            laboratórios.
          </p>
        </div>

        <div className={styles.stats} aria-label="Resumo do fórum">
          <div className={styles.statBox}>
            <strong>{threads.length}</strong>
            <span>Tópicos</span>
          </div>
          <div className={styles.statBox}>
            <strong>{repliesCount}</strong>
            <span>Respostas</span>
          </div>
          <div className={styles.statBox}>
            <strong>{resolvedCount}</strong>
            <span>Resolvidos</span>
          </div>
        </div>
      </header>

      <div className={styles.toolbar}>
        <nav className={styles.filters} aria-label="Filtrar tópicos">
          <Link
            href={buildForumHref({ q, abertos: onlyOpen })}
            className={`${styles.filterLink} ${!activeCategory && !onlyOpen ? styles.filterActive : ""}`}
          >
            Todos
          </Link>
          {FORUM_CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={buildForumHref({ categoria: cat, q, abertos: onlyOpen })}
              className={`${styles.filterLink} ${activeCategory === cat ? styles.filterActive : ""}`}
            >
              {FORUM_CATEGORY_LABELS[cat]}
            </Link>
          ))}
          <Link
            href={buildForumHref({
              categoria: activeCategory,
              q,
              abertos: true,
            })}
            className={`${styles.filterLink} ${onlyOpen ? styles.filterActive : ""}`}
          >
            Apenas abertos
          </Link>
        </nav>

        <form action="/forum" method="get" className={styles.searchForm}>
          {activeCategory ? (
            <input type="hidden" name="categoria" value={activeCategory} />
          ) : null}
          {onlyOpen ? <input type="hidden" name="abertos" value="1" /> : null}
          <label htmlFor="forum-search" className={styles.tags && undefined}>
            Pesquisar
          </label>
          <input
            id="forum-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Filtrar tópicos..."
            className={styles.input}
          />
          <button type="submit" className={styles.btn}>
            Ir
          </button>
        </form>
      </div>

      <section className={styles.board} aria-label="Lista de tópicos">
        <div className={styles.boardHead}>
          <span>Tópico</span>
          <span>Respostas</span>
          <span>Última atividade</span>
        </div>

        {threads.length === 0 ? (
          <div className={styles.row}>
            <p className={styles.threadExcerpt}>
              Ainda não há tópicos neste filtro.
            </p>
          </div>
        ) : (
          threads.map((thread) => {
            const plainExcerpt = bbcodeToPlainText(thread.body);
            const lastReply = thread.replies[thread.replies.length - 1];
            const lastAuthor = lastReply?.author ?? thread.author;
            const lastDate = (lastReply?.createdAt ?? thread.createdAt).slice(
              0,
              10,
            );
            const tags = thread.tags ?? [];

            return (
              <article key={thread.id} className={styles.row}>
                <div>
                  <div className={styles.threadMetaTop}>
                    <span className={styles.badge}>
                      {FORUM_CATEGORY_LABELS[thread.category]}
                    </span>
                    <span
                      className={`${styles.badge} ${thread.resolved ? "" : styles.badgeOpen}`}
                    >
                      {thread.resolved ? "Resolvido" : "Aberto"}
                    </span>
                    <span>
                      Por <strong>{thread.author}</strong> ·{" "}
                      {thread.createdAt.slice(0, 10)}
                    </span>
                    {thread.labHref ? (
                      <Link href={thread.labHref}>Ver laboratório</Link>
                    ) : null}
                  </div>

                  <h2 className={styles.threadTitle}>
                    <Link href={`/forum/${encodeURIComponent(thread.slug)}`}>
                      {thread.title}
                    </Link>
                  </h2>

                  {plainExcerpt ? (
                    <p className={styles.threadExcerpt}>
                      {plainExcerpt.slice(0, 190)}
                      {plainExcerpt.length > 190 ? "…" : ""}
                    </p>
                  ) : null}

                  {tags.length > 0 ? (
                    <div className={styles.tags}>
                      {tags.map((tag) => (
                        <span key={tag} className={styles.tag}>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className={styles.countCell}>
                  <strong>{thread.replies.length}</strong>
                  <span>respostas</span>
                </div>

                <div className={styles.activityCell}>
                  <strong>{lastAuthor}</strong>
                  <span>{lastDate}</span>
                </div>
              </article>
            );
          })
        )}
      </section>

      <ForumComposer defaultCategory={activeCategory ?? "redes"} />
    </main>
  );
}
