/** Camada Zero — componente UI Card. */
import type { ReactNode } from "react";
import styles from "./Card.module.css";
export default function Card({ children }: { children: ReactNode }) {
  return <div className={styles.card}>{children}</div>;
}
