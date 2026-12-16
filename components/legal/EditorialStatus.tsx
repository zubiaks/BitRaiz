import { formatDateLong } from "@/lib/date";
import styles from "./EditorialStatus.module.css";

type Props = {
  author: string;
  reviewer: string;
  reviewedAt: string;
};

export default function EditorialStatus({
  author,
  reviewer,
  reviewedAt,
}: Props) {
  const peerReviewed = Boolean(reviewer && reviewedAt);

  return (
    <div className={styles.status} data-peer-reviewed={peerReviewed}>
      <span>
        <strong>Autor</strong> {author || "Zubiaks"}
      </span>
      {peerReviewed ? (
        <span>
          <strong>Revisão por pares</strong> {reviewer} ·{" "}
          <time dateTime={reviewedAt}>{formatDateLong(reviewedAt)}</time>
        </span>
      ) : (
        <span>
          <strong>Estado editorial</strong> revisão por pares pendente
        </span>
      )}
    </div>
  );
}
