"use client";

import styles from "./Forum.module.css";

type CopyPostLinkButtonProps = {
  postId: string;
  sequentialNumber: number;
};

export default function CopyPostLinkButton({
  postId,
  sequentialNumber,
}: CopyPostLinkButtonProps) {
  return (
    <button
      type="button"
      className={styles.postNumber}
      title="Copiar link para este post"
      onClick={() => {
        const url = `${window.location.origin}${window.location.pathname}#post-${postId}`;
        navigator.clipboard.writeText(url).catch(() => {});
      }}
    >
      #{sequentialNumber}
    </button>
  );
}
