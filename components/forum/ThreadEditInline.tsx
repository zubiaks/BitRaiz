"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ThreadEditInline({
  slug,
  initialTitle,
  initialBody,
}: {
  slug: string;
  initialTitle: string;
  initialBody: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/forum/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim() }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? `Erro ${res.status}`);
        return;
      }
      setEditing(false);
      router.refresh();
    } catch {
      setError("Falha de rede.");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        style={{
          padding: "0.3rem 0.6rem",
          border: "1px solid var(--border)",
          borderRadius: "0.35rem",
          background: "transparent",
          color: "inherit",
          font: "inherit",
          fontSize: "0.78rem",
          cursor: "pointer",
        }}
      >
        Editar
      </button>
    );
  }

  return (
    <div style={{ display: "grid", gap: "0.5rem", marginTop: "0.5rem" }}>
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        style={{
          width: "100%",
          padding: "0.5rem",
          border: "1px solid var(--border)",
          borderRadius: "0.35rem",
          background: "var(--background)",
          color: "inherit",
          font: "inherit",
          fontSize: "0.9rem",
        }}
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={6}
        style={{
          width: "100%",
          padding: "0.5rem",
          border: "1px solid var(--border)",
          borderRadius: "0.35rem",
          background: "var(--background)",
          color: "inherit",
          font: "inherit",
          fontSize: "0.9rem",
          resize: "vertical",
        }}
      />
      {error && (
        <p style={{ color: "#dc2626", fontSize: "0.8rem", margin: 0 }}>
          {error}
        </p>
      )}
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          style={{
            padding: "0.3rem 0.6rem",
            border: "1px solid var(--border)",
            borderRadius: "0.35rem",
            background: "var(--surface)",
            color: "inherit",
            font: "inherit",
            fontSize: "0.78rem",
            cursor: "pointer",
          }}
        >
          {busy ? "A gravar…" : "Guardar"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={busy}
          style={{
            padding: "0.3rem 0.6rem",
            border: "1px solid var(--border)",
            borderRadius: "0.35rem",
            background: "transparent",
            color: "inherit",
            font: "inherit",
            fontSize: "0.78rem",
            cursor: "pointer",
          }}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
