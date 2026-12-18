import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { subjectFromAuthUser, userCan } from "@/lib/forum/access";
import { getForumDirectoryTree } from "@/lib/forum/directory";
import type { ForumNodeBranch } from "@/lib/forum/tree";
import { getForumThreads } from "@/lib/forum";
import { bbcodeToPlainText } from "@/lib/forum/bbcode";
import { FORUM_CATEGORY_LABELS } from "@/lib/forum/types";
import CategoryActionBar from "@/components/forum/CategoryActionBar";
import ForumComposer from "@/components/forum/ForumComposer";
import ForumNavBar from "@/components/forum/ForumNavBar";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ nodeId: string }>;
};

function findNodeWithPath(
  branches: readonly ForumNodeBranch[],
  targetId: string,
  trail: ForumNodeBranch[] = [],
): { node: ForumNodeBranch; path: ForumNodeBranch[] } | null {
  for (const branch of branches) {
    const nextTrail = [...trail, branch];
    if (branch.id === targetId) {
      return { node: branch, path: nextTrail };
    }
    const nested = findNodeWithPath(branch.children, targetId, nextTrail);
    if (nested) return nested;
  }
  return null;
}

function collectDescendantIds(branch: ForumNodeBranch): Set<string> {
  const ids = new Set<string>([branch.id]);
  for (const child of branch.children) {
    for (const id of collectDescendantIds(child)) ids.add(id);
  }
  return ids;
}

function flattenOptions(branches: readonly ForumNodeBranch[], depth = 0) {
  const out: Array<{
    id: string;
    label: string;
    kind: "area" | "folder" | "subfolder";
    isLocked?: boolean;
  }> = [];
  for (const b of branches) {
    out.push({
      id: b.id,
      label: `${depth === 0 ? "" : `${"  ".repeat(depth)}↳ `}${b.name}`,
      kind: b.kind,
      isLocked: b.isLocked,
    });
    if (b.children.length > 0)
      out.push(...flattenOptions(b.children, depth + 1));
  }
  return out;
}

export default async function ForumNodePage({ params }: PageProps) {
  const { nodeId } = await params;
  const user = await currentUser();
  const subject = subjectFromAuthUser(user);
  const directoryTree = getForumDirectoryTree(user);
  const found = findNodeWithPath(directoryTree, nodeId);

  if (!found) {
    notFound();
  }

  const { node, path } = found;
  const canAccessAdmin = userCan(user, "admin:access");
  const allowedIds = collectDescendantIds(node);

  const rawThreads = await getForumThreads({
    category: node.legacyCategory,
  });

  const threads = rawThreads.filter((t) => {
    const threadNodeId = (t as { nodeId?: string | null }).nodeId;
    return threadNodeId ? allowedIds.has(threadNodeId) : true;
  });

  const breadcrumbs = [
    { label: "Fórum", href: "/forum" },
    ...path
      .slice(0, -1)
      .map((p) => ({ label: p.name, href: `/forum/node/${p.id}` })),
    { label: node.name },
  ];

  return (
    <main className={`container ${styles.page}`}>
      <ForumNavBar
        breadcrumbs={breadcrumbs}
        canAccessAdmin={canAccessAdmin}
        activeTab="node"
      />

      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>
            {node.visibility === "cohort" ? "Turma" : "Subfórum"}
            {node.isLocked ? " · Bloqueado" : ""}
          </p>
          <h1 className={styles.title}>{node.name}</h1>
          <p className={styles.subtitle}>{node.description}</p>
        </div>

        <div className={styles.stats}>
          <div className={styles.statBox}>
            <strong>{node.children.length}</strong>
            <span>Subpastas</span>
          </div>
          <div className={styles.statBox}>
            <strong>{threads.length}</strong>
            <span>Tópicos</span>
          </div>
        </div>
      </header>

      {node.children.length > 0 ? (
        <section className={styles.board} aria-label="Subpastas">
          <div className={styles.boardHead}>
            <span>Subpasta</span>
            <span>Tópicos/nós</span>
            <span>Estado</span>
          </div>
          {node.children.map((child) => (
            <div key={child.id} className={styles.row}>
              <div>
                <h2 className={styles.threadTitle}>
                  <Link href={`/forum/node/${encodeURIComponent(child.id)}`}>
                    {child.name}
                  </Link>
                </h2>
                <p className={styles.threadExcerpt}>{child.description}</p>
              </div>
              <div className={styles.countCell}>
                <strong>{child.children.length}</strong>
                <span>ramos</span>
              </div>
              <div className={styles.activityCell}>
                <strong>{child.isLocked ? "Bloqueada" : "Aberta"}</strong>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <CategoryActionBar
        role={subject.role}
        category={node.legacyCategory ?? "redes"}
        categoryLabel={node.name}
        nodeId={node.id}
        nodeLocked={node.isLocked}
      />

      <section className={styles.board} aria-label="Tópicos desta secção">
        <div className={styles.boardHead}>
          <span>Tópico</span>
          <span>Respostas</span>
          <span>Última atividade</span>
        </div>

        {threads.length === 0 ? (
          <div className={styles.row}>
            <p className={styles.threadExcerpt}>Ainda não há tópicos aqui.</p>
          </div>
        ) : (
          threads.map((thread) => {
            const excerpt = bbcodeToPlainText(thread.body);
            const lastReply = thread.replies[thread.replies.length - 1];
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
                  </div>
                  <h2 className={styles.threadTitle}>
                    <Link href={`/forum/${encodeURIComponent(thread.slug)}`}>
                      {thread.title}
                    </Link>
                  </h2>
                  {excerpt ? (
                    <p className={styles.threadExcerpt}>
                      {excerpt.slice(0, 190)}
                      {excerpt.length > 190 ? "…" : ""}
                    </p>
                  ) : null}
                </div>
                <div className={styles.countCell}>
                  <strong>{thread.replies.length}</strong>
                  <span>respostas</span>
                </div>
                <div className={styles.activityCell}>
                  <strong>{lastReply?.author ?? thread.author}</strong>
                  <span>
                    {(lastReply?.createdAt ?? thread.createdAt).slice(0, 10)}
                  </span>
                </div>
              </article>
            );
          })
        )}
      </section>

      {user ? (
        <ForumComposer
          role={subject.role}
          defaultCategory={node.legacyCategory ?? "redes"}
          nodeOptions={flattenOptions(directoryTree)}
          defaultNodeId={node.id}
        />
      ) : null}
    </main>
  );
}
