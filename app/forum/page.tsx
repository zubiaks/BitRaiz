import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { subjectFromAuthUser, userCan } from "@/lib/forum/access";
import { getForumDirectoryTree } from "@/lib/forum/directory";
import type { ForumNodeBranch } from "@/lib/forum/tree";
import { getForumThreads } from "@/lib/forum";
import { bbcodeToPlainText } from "@/lib/forum/bbcode";
import {
  FORUM_CATEGORIES,
  FORUM_CATEGORY_LABELS,
  isForumCategory,
} from "@/lib/forum/types";
import CategoryActionBar from "@/components/forum/CategoryActionBar";
import ForumNavBar from "@/components/forum/ForumNavBar";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{
    categoria?: string;
    q?: string;
    abertos?: string;
  }>;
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

function collectDescendantIds(branch: ForumNodeBranch): Set<string> {
  const ids = new Set<string>([branch.id]);
  for (const child of branch.children) {
    for (const id of collectDescendantIds(child)) {
      ids.add(id);
    }
  }
  return ids;
}

export default async function ForumPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const activeCategory = isForumCategory(params.categoria)
    ? params.categoria
    : undefined;
  const onlyOpen = params.abertos === "1";
  const q = params.q?.trim() ?? "";

  const user = await currentUser();
  const subject = subjectFromAuthUser(user);
  const directoryTree = getForumDirectoryTree(user);
  const canAccessAdmin = userCan(user, "admin:access");

  const [threads, allThreads] = await Promise.all([
    getForumThreads({
      category: activeCategory,
      q,
      onlyOpen,
    }),
    getForumThreads({}),
  ]);

  const resolvedCount = threads.filter((t) => t.resolved).length;
  const repliesCount = threads.reduce((acc, t) => acc + t.replies.length, 0);
  const currentCategory = activeCategory ?? "redes";

  return (
    <main className={`container ${styles.page}`}>
      <ForumNavBar
        breadcrumbs={[{ label: "Fórum" }]}
        canAccessAdmin={canAccessAdmin}
        activeTab={onlyOpen ? "open" : "index"}
      />

      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>Comunidade BitRaiz</p>
          <h1 className={styles.title}>Fórum da Comunidade</h1>
          <p className={styles.subtitle}>
            Conversas, achados, clips, desafios e notas de lab — entra numa área
            do diretório ou acompanha os tópicos recentes.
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

      <section className={styles.board} aria-label="Áreas e pastas do fórum">
        <div className={styles.boardHead}>
          <span>Áreas do diretório</span>
          <span>Pastas</span>
          <span>Último tópico</span>
        </div>

        {directoryTree.map((area) => {
          const href = `/forum/node/${encodeURIComponent(area.id)}`;
          const areaIds = collectDescendantIds(area);
          const areaThreads = allThreads
            .filter((t) => {
              const threadNodeId = (t as { nodeId?: string | null }).nodeId;
              if (threadNodeId) return areaIds.has(threadNodeId);
              return area.legacyCategory
                ? t.category === area.legacyCategory
                : false;
            })
            .sort((a, b) => {
              const aLast =
                a.replies[a.replies.length - 1]?.createdAt ?? a.createdAt;
              const bLast =
                b.replies[b.replies.length - 1]?.createdAt ?? b.createdAt;
              return bLast.localeCompare(aLast);
            });
          const latestThread = areaThreads[0];
          const lastReply =
            latestThread?.replies[latestThread.replies.length - 1];
          const lastAuthor = lastReply?.author ?? latestThread?.author;
          const lastDate = (
            lastReply?.createdAt ?? latestThread?.createdAt
          )?.slice(0, 10);

          return (
            <div key={area.id} className={styles.row}>
              <div>
                <div className={styles.threadMetaTop}>
                  <span className={styles.badge}>
                    {area.visibility === "cohort" ? "Turma" : "Área"}
                  </span>
                  {area.isLocked ? (
                    <span className={styles.badge}>Bloqueada</span>
                  ) : null}
                </div>
                <h2 className={styles.threadTitle}>
                  <Link href={href}>{area.name}</Link>
                </h2>
                <p className={styles.threadExcerpt}>{area.description}</p>
              </div>

              <div className={styles.countCell}>
                <strong>{area.children.length}</strong>
                <span>subnós</span>
              </div>

              <div className={styles.activityCell}>
                {latestThread ? (
                  <>
                    <Link
                      href={`/forum/${encodeURIComponent(latestThread.slug)}`}
                    >
                      <strong>{latestThread.title}</strong>
                    </Link>
                    <span>
                      {lastAuthor} · {lastDate}
                    </span>
                  </>
                ) : canAccessAdmin ? (
                  <Link href="/admin">Abrir /admin</Link>
                ) : (
                  <span>
                    {area.visibility === "cohort"
                      ? "Membros da turma"
                      : "Sem tópicos"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </section>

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
              href={buildForumHref({
                categoria: cat,
                q,
                abertos: onlyOpen,
              })}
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
          <label htmlFor="forum-search">Pesquisar</label>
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

      <CategoryActionBar
        role={subject.role}
        category={currentCategory}
        categoryLabel={FORUM_CATEGORY_LABELS[currentCategory]}
      />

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
            const isPinned = Boolean((thread as { pinned?: boolean }).pinned);
            const isLocked = Boolean((thread as { locked?: boolean }).locked);

            return (
              <article key={thread.id} className={styles.row}>
                <div>
                  <div className={styles.threadMetaTop}>
                    <span className={styles.badge}>
                      {FORUM_CATEGORY_LABELS[thread.category]}
                    </span>
                    {isPinned ? (
                      <span className={styles.badge}>Fixado</span>
                    ) : null}
                    {isLocked ? (
                      <span className={styles.badge}>Bloqueado</span>
                    ) : null}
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

      {!user ? (
        <section className={styles.composerBox} aria-label="Iniciar sessão">
          <p className={styles.threadExcerpt}>
            Inicia sessão para criar posts, anexar mídia ou responder nos
            tópicos.
          </p>
          <div style={{ marginTop: "0.75rem" }}>
            <Link href="/entrar" className={styles.btnPrimary}>
              Entrar
            </Link>
          </div>
        </section>
      ) : null}
    </main>
  );
}
