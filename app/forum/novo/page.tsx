import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { subjectFromAuthUser, userCan } from "@/lib/forum/access";
import { getForumDirectoryTree } from "@/lib/forum/directory";
import type { ForumNodeBranch } from "@/lib/forum/tree";
import { FORUM_CATEGORY_LABELS, isForumCategory } from "@/lib/forum/types";
import ForumComposer from "@/components/forum/ForumComposer";
import ForumNavBar from "@/components/forum/ForumNavBar";
import styles from "@/components/forum/Forum.module.css";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{
    categoria?: string;
    node?: string;
  }>;
};

type NodeOption = {
  id: string;
  label: string;
  kind: "area" | "folder" | "subfolder";
  isLocked?: boolean;
};

function flattenTreeOptions(
  branches: readonly ForumNodeBranch[],
  depth = 0,
): NodeOption[] {
  const out: NodeOption[] = [];
  for (const branch of branches) {
    const prefix = depth === 0 ? "" : `${"  ".repeat(depth)}↳ `;
    out.push({
      id: branch.id,
      label: `${prefix}${branch.name}`,
      kind: branch.kind,
      isLocked: branch.isLocked,
    });
    if (branch.children.length > 0) {
      out.push(...flattenTreeOptions(branch.children, depth + 1));
    }
  }
  return out;
}

function findNodeInTree(
  branches: readonly ForumNodeBranch[],
  targetId: string,
): ForumNodeBranch | null {
  for (const branch of branches) {
    if (branch.id === targetId) return branch;
    const nested = findNodeInTree(branch.children, targetId);
    if (nested) return nested;
  }
  return null;
}

export default async function NewForumThreadPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const user = await currentUser();
  const subject = subjectFromAuthUser(user);
  const directoryTree = getForumDirectoryTree(user);
  const nodeOptions = flattenTreeOptions(directoryTree);
  const canAccessAdmin = userCan(user, "admin:access");

  const selectedNode = params.node
    ? findNodeInTree(directoryTree, params.node)
    : null;

  const defaultCategory = isForumCategory(params.categoria)
    ? params.categoria
    : (selectedNode?.legacyCategory ?? "redes");

  const breadcrumbs = [
    { label: "Fórum", href: "/forum" },
    ...(selectedNode
      ? [
          {
            label: selectedNode.name,
            href: `/forum/node/${encodeURIComponent(selectedNode.id)}`,
          },
        ]
      : []),
    { label: "Novo tópico" },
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
          <p className={styles.eyebrow}>Editor do fórum</p>
          <h1 className={styles.title}>Criar novo tópico</h1>
          <p className={styles.subtitle}>
            Secção predefinida:{" "}
            <strong>{FORUM_CATEGORY_LABELS[defaultCategory]}</strong>
            {selectedNode ? (
              <>
                {" "}
                · Pasta: <strong>{selectedNode.name}</strong>
              </>
            ) : null}
          </p>
        </div>
      </header>

      {user ? (
        <ForumComposer
          role={subject.role}
          defaultCategory={defaultCategory}
          nodeOptions={nodeOptions}
          defaultNodeId={selectedNode?.id ?? ""}
        />
      ) : (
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
      )}
    </main>
  );
}
