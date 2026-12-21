import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { subjectFromAuthUser, userCan } from "@/lib/forum/access";
import { getForumDirectoryTree } from "@/lib/forum/directory";
import type { ForumNodeBranch } from "@/lib/forum/tree";
import { applyForumFilters, parseForumFilters } from "@/lib/forum/filters";
import { getForumThreads, getForumThreadReads } from "@/lib/forum";
import { bbcodeToPlainText } from "@/lib/forum/bbcode";
import {
  FORUM_CATEGORY_LABELS,
  isForumCategory,
  type ForumCategory,
} from "@/lib/forum/types";
import CategoryActionBar from "@/components/forum/CategoryActionBar";
import ForumNavBar from "@/components/forum/ForumNavBar";
import { ForumFiltersBar } from "./filters-bar";
import { PresenceHeartbeat } from "@/components/forum/PresenceHeartbeat";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{
    categoria?: string;
    q?: string;
    abertos?: string;
    nodeId?: string;
    tag?: string;
    estado?: string;
    sort?: string;
    author?: string;
    limit?: string;
    offset?: string;
    bookmarked?: string;
  }>;
};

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

  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.author) sp.set("author", params.author);
  if (params.nodeId) sp.set("nodeId", params.nodeId);
  if (params.tag) sp.set("tag", params.tag);
  if (params.estado) sp.set("estado", params.estado);
  if (params.sort) sp.set("sort", params.sort);
  if (params.limit) sp.set("limit", params.limit);
  if (params.offset) sp.set("offset", params.offset);
  if (params.abertos === "1") sp.set("abertos", "1");
  if (params.categoria) sp.set("categoria", params.categoria);
  if (params.bookmarked === "1") sp.set("bookmarked", "1");

  const filters = parseForumFilters(sp);
  if (params.abertos === "1") filters.estado = "aberto";

  const user = await currentUser();
  const subject = subjectFromAuthUser(user);
  const directoryTree = getForumDirectoryTree(user);
  const canAccessAdmin = userCan(user, "admin:access");

  // Leituras de tópico para o selo "Novo".
  let readsBySlug: Record<string, string> = {};
  if (user) {
    try {
      const store = await getForumThreadReads();
      readsBySlug = await store.listThreadReadsForUser(user.id);
    } catch {
      // Falha silenciosa: leituras são um enriquecimento, não crítico.
      readsBySlug = {};
    }
  }

  // Presença online: busca contagem de registados e visitantes.
  let presence = { registados: 0, visitantes: 0 };
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/api/forum/presenca`,
      { cache: "no-store", credentials: "include" },
    );
    if (res.ok) {
      presence = await res.json();
    }
  } catch {
    // Falha silenciosa: presença é um enriquecimento, não crítico.
  }

  const allThreads = await getForumThreads({
    category: activeCategory,
    q: filters.q,
  });

  // Filtro "Apenas guardados": requer sessão e busca os slugs guardados.
  let bookmarkedSlugs: string[] | null = null;
  if (filters.onlyBookmarks && user) {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/api/forum/bookmarks`,
        { cache: "no-store", credentials: "include" },
      );
      if (res.ok) {
        const data = await res.json();
        bookmarkedSlugs = Array.isArray(data.bookmarks) ? data.bookmarks : [];
      }
    } catch {
      bookmarkedSlugs = [];
    }
  }

  let threads = allThreads;
  if (bookmarkedSlugs !== null) {
    threads = threads.filter((t) => bookmarkedSlugs!.includes(t.slug));
  }

  const {
    threads: paginatedThreads,
    total,
    hasMore,
  } = applyForumFilters(threads, filters);

  const resolvedCount = paginatedThreads.filter((t) => t.resolved).length;
  const repliesCount = paginatedThreads.reduce(
    (acc, t) => acc + t.replies.length,
    0,
  );
  const currentCategory: ForumCategory = (activeCategory ??
    "redes") as ForumCategory;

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
            <strong>{paginatedThreads.length}</strong>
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

      <ForumFiltersBar
        filters={{
          q: filters.q ?? "",
          author: filters.author ?? "",
          nodeId: filters.nodeId ?? "",
          tag: filters.tag ?? "",
          estado: filters.estado ?? "",
          sort: filters.sort,
          limit: String(filters.limit),
          offset: String(filters.offset),
          bookmarked: filters.onlyBookmarks ? "1" : "",
        }}
        activeCategory={activeCategory}
        total={total}
        hasMore={hasMore}
      />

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

        {paginatedThreads.length === 0 ? (
          <div className={styles.row}>
            <p className={styles.threadExcerpt}>
              Ainda não há tópicos neste filtro.
            </p>
          </div>
        ) : (
          paginatedThreads.map((thread) => {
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
            const isNew = Boolean(
              user &&
              readsBySlug[thread.slug] &&
              (thread.replies[thread.replies.length - 1]?.createdAt ??
                thread.createdAt) > readsBySlug[thread.slug],
            );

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
                    {isNew && <span className={styles.badge}>Novo</span>}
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

      <footer
        style={{
          marginTop: "2rem",
          padding: "1rem",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
          background: "color-mix(in srgb, currentColor 3%, transparent)",
          fontSize: "0.85rem",
        }}
      >
        <PresenceHeartbeat />
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "9999px",
              background:
                presence.registados > 0 ? "var(--success)" : "var(--muted)",
            }}
          ></span>
          Quem está online: <strong>{presence.registados}</strong> registado
          {presence.registados !== 1 ? "s" : ""},{" "}
          <strong>{presence.visitantes}</strong> visitante
          {presence.visitantes !== 1 ? "s" : ""}
        </span>
      </footer>
    </main>
  );
}
