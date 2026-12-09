/** Camada Zero — componente UI StatCard. */
import styles from "./StatCard.module.css";
export default function StatCard({
  value,
  label,
}: {
  value: string | number;
  label: string;
}) {
  return (
    <div className={styles.stat}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}
