import type { ForumNodeBranch } from "@/lib/forum/tree";
import styles from "@/components/forum/Forum.module.css";

type DirectoryTreePreviewProps = {
  branches: readonly ForumNodeBranch[];
};

const KIND_LABELS: Record<ForumNodeBranch["kind"], string> = {
  area: "Área",
  folder: "Pasta",
  subfolder: "Subpasta",
};

function renderBranch(branch: ForumNodeBranch, depth = 0): React.ReactNode[] {
  const paddingLeft = depth * 20;

  return [
    <div
      key={branch.id}
      className={styles.row}
      style={{ paddingLeft: `${16 + paddingLeft}px` }}
    >
      <div>
        <div className={styles.threadMetaTop}>
          <span className={styles.badge}>{KIND_LABELS[branch.kind]}</span>
          <span className={styles.badge}>
            {branch.visibility === "cohort" ? "Turma" : branch.visibility}
          </span>
          {branch.isLocked ? (
            <span className={styles.badge}>Bloqueada</span>
          ) : null}
          {branch.cohort ? (
            <span className={styles.badge}>Regras: {branch.cohort.status}</span>
          ) : null}
        </div>
        <h3 className={styles.threadTitle}>{branch.name}</h3>
        {branch.description ? (
          <p className={styles.threadExcerpt}>{branch.description}</p>
        ) : null}
      </div>

      <div className={styles.countCell}>
        <strong>{branch.children.length}</strong>
        <span>filhos</span>
      </div>

      <div className={styles.activityCell}>
        <strong>pos {branch.position}</strong>
        <span>/{branch.slug}</span>
      </div>
    </div>,
    ...branch.children.flatMap((child) => renderBranch(child, depth + 1)),
  ];
}

export default function DirectoryTreePreview({
  branches,
}: DirectoryTreePreviewProps) {
  return (
    <section className={styles.board} aria-label="Árvore do diretório">
      <div className={styles.boardHead}>
        <span>Hierarquia (Área → Pasta → Subpasta)</span>
        <span>Subnós</span>
        <span>Ordem / Slug</span>
      </div>

      {branches.length === 0 ? (
        <div className={styles.row}>
          <p className={styles.threadExcerpt}>
            Nenhum nó visível para a sessão atual.
          </p>
        </div>
      ) : (
        branches.flatMap((branch) => renderBranch(branch, 0))
      )}
    </section>
  );
}
