import Link from "next/link";
import type { UserRole } from "@/lib/auth/permissions";
import { getForumUiCapabilities } from "@/lib/forum/role-ui";
import type { ForumCategory } from "@/lib/forum/types";
import styles from "./Forum.module.css";

type CategoryActionBarProps = {
  role?: UserRole;
  category: ForumCategory;
  categoryLabel: string;
  nodeId?: string;
  nodeLocked?: boolean;
  composerAnchorId?: string;
};

export default function CategoryActionBar({
  role = "member",
  category,
  categoryLabel,
  nodeId,
  nodeLocked = false,
  composerAnchorId = "forum-composer",
}: CategoryActionBarProps) {
  const ui = getForumUiCapabilities(role);
  const canCreateHere = !nodeLocked || ui.canBypassLockedNode;
  const composerHref = nodeId
    ? `#${composerAnchorId}`
    : `/forum?category=${encodeURIComponent(category)}#${composerAnchorId}`;

  return (
    <div className={styles.toolbar} aria-label={`Ações em ${categoryLabel}`}>
      <div>
        <strong>{categoryLabel}</strong>
        {nodeLocked ? (
          <span className={styles.tag} style={{ marginLeft: "0.5rem" }}>
            Secção bloqueada para posts normais
          </span>
        ) : null}
      </div>

      <div className={styles.toolbarButtons}>
        {canCreateHere ? (
          <a
            href={composerHref}
            className={`${styles.btn} ${styles.btnPrimary}`}
          >
            {ui.createLabel}
          </a>
        ) : (
          <span className={styles.tag}>Apenas leitura neste nó</span>
        )}

        {ui.showAdminLink ? (
          <Link href="/admin" className={styles.btn}>
            Painel Admin
          </Link>
        ) : null}
      </div>
    </div>
  );
}
