import Link from "next/link";
import styles from "./Forum.module.css";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

type ForumNavBarProps = {
  breadcrumbs: readonly BreadcrumbItem[];
  canAccessAdmin: boolean;
  activeTab: "index" | "open" | "search" | "node" | "new";
};

export default function ForumNavBar({
  breadcrumbs,
  canAccessAdmin,
  activeTab,
}: ForumNavBarProps) {
  return (
    <header className={styles.toolbar} aria-label="Navegação do fórum">
      <nav aria-label="Breadcrumb" className={styles.filters}>
        {breadcrumbs.map((item, idx) => (
          <span
            key={`${item.label}-${idx}`}
            style={{
              display: "inline-flex",
              gap: "0.35rem",
              alignItems: "center",
            }}
          >
            {idx > 0 ? <span aria-hidden="true">/</span> : null}
            {item.href ? (
              <Link href={item.href} className={styles.filterLink}>
                {item.label}
              </Link>
            ) : (
              <strong className={styles.filterActive}>{item.label}</strong>
            )}
          </span>
        ))}
      </nav>

      <nav aria-label="Secções do fórum" className={styles.filters}>
        <Link
          href="/forum"
          className={`${styles.filterLink} ${activeTab === "index" ? styles.filterActive : ""}`}
        >
          Índice
        </Link>
        <Link
          href="/forum?abertos=1"
          className={`${styles.filterLink} ${activeTab === "open" ? styles.filterActive : ""}`}
        >
          Abertos
        </Link>
        <Link
          href="/pesquisar"
          className={`${styles.filterLink} ${activeTab === "search" ? styles.filterActive : ""}`}
        >
          Pesquisar
        </Link>
        <Link
          href="/forum/novo"
          className={`${styles.filterLink} ${activeTab === "new" ? styles.filterActive : ""}`}
        >
          Novo post
        </Link>
        {canAccessAdmin ? (
          <Link href="/admin" className={styles.filterLink}>
            Admin · Staff
          </Link>
        ) : null}
      </nav>
    </header>
  );
}
