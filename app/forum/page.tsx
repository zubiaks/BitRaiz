/**
 * BitRaiz — Índice do fórum.
 *
 * Apenas o que é preciso para entrar numa conversa: áreas de entrada
 * e uma lista curta de tópicos recentes. Com painel de presença online.
 */
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getForumDirectoryTree } from "@/lib/forum/directory";
import { getForumThreads } from "@/lib/forum";
import { bbcodeToPlainText } from "@/lib/forum/bbcode";
import { FORUM_CATEGORY_LABELS } from "@/lib/forum/types";
import AreaHeader from "@/components/layout/AreaHeader";
import { PresenceHeartbeat } from "@/components/forum/PresenceHeartbeat";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

export default async function ForumPage() {
  const user = await currentUser();
  const directoryTree = getForumDirectoryTree(user);

  let presence = { registados: 0, visitantes: 0 };
  try {
    const res = await fetch("/api/forum/presenca", {
      cache: "no-store",
    });
    if (res.ok) presence = await res.json();
  } catch {
    // silent: presence is enrichment only
  }

  const threads = await getForumThreads({});
  const recentThreads = threads.slice(0, 8);

  return (
    <main className={`container ${styles.page}`}>
      <AreaHeader
        area="forum"
        title="Fórum da Comunidade"
        description="Áreas de conversa e tópicos recentes. Entra numa área ou lê o que está a acontecer agora."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Fórum", href: "/forum" },
        ]}
      />

      <section className={styles.board} aria-label="Áreas de entrada">
        <div className={styles.boardHead}>
          <span>Área</span>
          <span>O que é</span>
          <span>Tópicos</span>
        </div>

        {directoryTree.map((area) => (
          <div key={area.id} className={styles.row}>
            <div>
              <div className={styles.threadMetaTop}>
                <span className={styles.badge}>
                  {area.visibility === "cohort" ? "Turma" : "Área"}
                </span>
                {area.isLocked && (
                  <span className={styles.badge}>Bloqueada</span>
                )}
              </div>
              <h2 className={styles.threadTitle}>
                <Link href={`/forum/node/${encodeURIComponent(area.id)}`}>
                  {area.name}
                </Link>
              </h2>
              {area.description && (
                <p className={styles.threadExcerpt}>{area.description}</p>
              )}
            </div>

            <div className={styles.countCell}>
              <strong>{area.children.length}</strong>
              <span>subnós</span>
            </div>

            <div className={styles.activityCell}>
              <Link href={`/forum/node/${encodeURIComponent(area.id)}`}>
                Ver área →
              </Link>
            </div>
          </div>
        ))}
      </section>

      <section className={styles.board} aria-label="Tópicos recentes">
        <div className={styles.boardHead}>
          <span>Tópico</span>
          <span>Respostas</span>
          <span>Última atividade</span>
        </div>

        {recentThreads.length === 0 ? (
          <div className={styles.row}>
            <p className={styles.threadExcerpt}>
              Ainda não há tópicos. Seja o primeiro a abrir uma conversa.
            </p>
          </div>
        ) : (
          recentThreads.map((thread) => {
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
              (thread.replies[thread.replies.length - 1]?.createdAt ??
                thread.createdAt) > thread.createdAt,
            );

            return (
              <article key={thread.id} className={styles.row}>
                <div>
                  <div className={styles.threadMetaTop}>
                    <span className={styles.badge}>
                      {FORUM_CATEGORY_LABELS[thread.category]}
                    </span>
                    {isPinned && <span className={styles.badge}>Fixado</span>}
                    {isLocked && (
                      <span className={styles.badge}>Bloqueado</span>
                    )}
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
                  </div>

                  <h2 className={styles.threadTitle}>
                    <Link href={`/forum/${encodeURIComponent(thread.slug)}`}>
                      {thread.title}
                    </Link>
                  </h2>

                  {plainExcerpt ? (
                    <p className={styles.threadExcerpt}>
                      {plainExcerpt.slice(0, 160)}
                      {plainExcerpt.length > 160 ? "…" : ""}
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

      <footer className={styles.presencePanel} aria-label="Quem está online">
        <PresenceHeartbeat />
        <span
          className={styles.presenceDot}
          style={{
            background:
              presence.registados > 0 ? "var(--success)" : "var(--muted)",
          }}
          aria-hidden="true"
        />
        <span>
          Quem está online: <strong>{presence.registados}</strong> registado
          {presence.registados !== 1 ? "s" : ""},{" "}
          <strong>{presence.visitantes}</strong> visitante
          {presence.visitantes !== 1 ? "s" : ""}
        </span>
      </footer>

      {!user && (
        <section className={styles.composerBox} aria-label="Iniciar sessão">
          <p className={styles.threadExcerpt}>
            Inicia sessão para criar tópicos, responder ou guardar favoritos.
            Não precisas de conta para ler.
          </p>
          <div style={{ marginTop: "0.5rem" }}>
            <Link href="/entrar" className="actionPrimary">
              Entrar
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
