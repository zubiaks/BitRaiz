"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  slug: string;
  isPinned: boolean;
  isLocked: boolean;
};

export default function ThreadModerationBar({
  slug,
  isPinned,
  isLocked,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle(field: "isPinned" | "isLocked") {
    setBusy(true);
    try {
      const res = await fetch(`/api/forum/${slug}/moderate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [field === "isPinned" ? "isPinned" : "isLocked"]: !(field ===
          "isPinned"
            ? isPinned
            : isLocked),
        }),
      });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Remover este tópico permanentemente?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/forum/${slug}`, { method: "DELETE" });
      if (res.ok) router.push("/forum");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
      <button type="button" disabled={busy} onClick={() => toggle("isPinned")}>
        {isPinned ? "Desfixar" : "Fixar"}
      </button>
      <button type="button" disabled={busy} onClick={() => toggle("isLocked")}>
        {isLocked ? "Desbloquear" : "Bloquear"}
      </button>
      <button type="button" disabled={busy} onClick={remove}>
        Remover
      </button>
    </div>
  );
}
