// components/forum/ForumThreadActions.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ForumThreadActions({
  slug,
  initialResolved,
}: {
  slug: string;
  initialResolved: boolean;
}) {
  const router = useRouter();
  const [resolved, setResolved] = useState(initialResolved);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function toggleResolved() {
    setBusy(true);
    try {
      const res = await fetch(`/api/forum/${encodeURIComponent(slug)}`, {
        method: "PATCH",
      });
      if (res.ok) {
        const data = (await res.json()) as { thread: { resolved: boolean } };
        setResolved(data.thread.resolved);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function onReply(event: React.FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/forum/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author: author || undefined, body }),
      });
      if (res.ok) {
        setBody("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ marginTop: "1.25rem", display: "grid", gap: "1rem" }}>
      <div>
        <button type="button" onClick={toggleResolved} disabled={busy}>
          {resolved ? "Reabrir tópico" : "Marcar como resolvido"}
        </button>
      </div>
      <form onSubmit={onReply} style={{ display: "grid", gap: "0.5rem" }}>
        <input
          type="text"
          placeholder="O teu nome (opcional)"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />
        <textarea
          rows={3}
          placeholder="Escreve uma resposta útil para a turma..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        />
        <button type="submit" disabled={busy}>
          Responder
        </button>
      </form>
    </div>
  );
}
