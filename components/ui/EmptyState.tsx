/** Estado vazio acessível. */
import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";
export default function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className={styles.empty}>
      <span aria-hidden="true">0</span>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </section>
  );
}
