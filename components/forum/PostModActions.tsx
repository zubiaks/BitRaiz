"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/components/forum/Forum.module.css";

type Props = {
  slug: string;
  replyId: string;
  isHidden: boolean;
  isAuthorPost: boolean;
};

export default function PostModActions({
  slug,
  replyId,
  isHidden,
  isAuthorPost,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggleHidden() {
    setBusy(true);
    try {
      const action = isHidden ? "restore_reply" : "hide_reply";
      const res = await fetch(`/api/admin/moderacao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, threadSlug: slug, replyId }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function removeReply() {
    if (!confirm("Remover esta resposta permanentemente?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/forum/${slug}/replies/${replyId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        display: "flex",
        gap: "0.5rem",
        flexWrap: "wrap",
        marginTop: "0.5rem",
      }}
    >
      <button
        type="button"
        disabled={busy}
        onClick={toggleHidden}
        className={`${styles.btn} ${styles.btnMod}`}
      >
        {isHidden ? "Restaurar" : "Ocultar"}
      </button>
      {!isAuthorPost && (
        <button
          type="button"
          disabled={busy}
          onClick={removeReply}
          className={`${styles.btn} ${styles.btnMod} ${styles.btnModDanger}`}
        >
          Apagar
        </button>
      )}
    </div>
  );
}
