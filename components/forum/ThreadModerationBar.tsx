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
  const [error, setError] = useState<string | null>(null);
  const [localPinned, setLocalPinned] = useState(isPinned);
  const [localLocked, setLocalLocked] = useState(isLocked);

  async function toggle(field: "isPinned" | "isLocked") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/forum/${slug}/moderate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [field === "isPinned" ? "isPinned" : "isLocked"]: !(field ===
          "isPinned"
            ? localPinned
            : localLocked),
        }),
      });
      if (res.ok) {
        if (field === "isPinned") setLocalPinned((p) => !p);
        else setLocalLocked((l) => !l);
        router.refresh();
      } else if (res.status === 403) {
        setError("Sem permissão para moderar este tópico.");
      } else {
        setError(`Erro ${res.status} ao alterar o tópico.`);
      }
    } catch {
      setError("Falha de ligação ao alterar o tópico.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Remover este tópico permanentemente?")) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/forum/${slug}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/forum");
      } else if (res.status === 403) {
        setError("Sem permissão para remover este tópico.");
      } else {
        setError(`Erro ${res.status} ao remover o tópico.`);
      }
    } catch {
      setError("Falha de ligação ao remover o tópico.");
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
        alignItems: "center",
      }}
    >
      <button type="button" disabled={busy} onClick={() => toggle("isPinned")}>
        {localPinned ? "Desfixar" : "Fixar"}
      </button>
      <button type="button" disabled={busy} onClick={() => toggle("isLocked")}>
        {localLocked ? "Desbloquear" : "Bloquear"}
      </button>
      <button type="button" disabled={busy} onClick={remove}>
        Remover
      </button>
      {error ? (
        <p
          style={{
            marginLeft: "0.5rem",
            color: "#dc2626",
            fontSize: "0.78rem",
            whiteSpace: "nowrap",
          }}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
