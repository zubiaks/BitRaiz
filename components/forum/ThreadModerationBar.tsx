"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "@/components/forum/Forum.module.css";

type Props = {
  slug: string;
  isPinned: boolean;
  isLocked: boolean;
  categoryId: string | null;
  prefixId: string | null;
  categories: { id: string; name: string; sectionTitle: string }[];
  prefixes: { id: string; label: string }[];
};

export default function ThreadModerationBar(props: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function patch(payload: Record<string, unknown>) {
    setBusy(true);
    try {
      await fetch(`/api/forum/${encodeURIComponent(props.slug)}/moderate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.modBar}>
      <button
        type="button"
        className={styles.btn}
        disabled={busy}
        onClick={() => patch({ isPinned: !props.isPinned })}
      >
        {props.isPinned ? "📌 Desafixar" : "📌 Fixar no topo"}
      </button>
      <button
        type="button"
        className={styles.btn}
        disabled={busy}
        onClick={() => patch({ isLocked: !props.isLocked })}
      >
        {props.isLocked ? "🔓 Destrancar" : "🔒 Trancar tópico"}
      </button>
      <select
        className={styles.select}
        disabled={busy}
        defaultValue={props.categoryId ?? ""}
        onChange={(e) => patch({ categoryId: e.target.value })}
      >
        {props.categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.sectionTitle} › {c.name}
          </option>
        ))}
      </select>
      <select
        className={styles.select}
        disabled={busy}
        defaultValue={props.prefixId ?? ""}
        onChange={(e) => patch({ prefixId: e.target.value || null })}
      >
        <option value="">Sem prefixo</option>
        {props.prefixes.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  );
}
