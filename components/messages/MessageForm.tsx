"use client";

import { useCallback, useState } from "react";

type Props = {
  conversationId: string;
  onSuccess?: () => void;
};

export default function MessageForm({
  conversationId,
  onSuccess,
}: Props) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const send = useCallback(async () => {
    const value = body.trim();
    if (!value) return;
    setBusy(true);

    try {
      const response = await fetch(`/api/mensagens/${conversationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: value }),
      });

      if (!response.ok) {
        return;
      }

      setBody("");
      void onSuccess?.();
    } catch {
    } finally {
      setBusy(false);
    }
  }, [body, conversationId, onSuccess]);

  return (
    <div
      style={{
        display: "flex",
        gap: "0.5rem",
        borderTop: "1px solid var(--border)",
        paddingTop: "0.75rem",
      }}
    >
      <textarea
        id="mensagem-corpo"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Escreve a tua mensagem…"
        rows={1}
        maxLength={5000}
        disabled={busy}
        style={{
          flex: 1,
          resize: "vertical",
          minHeight: "2.5rem",
          maxHeight: "10rem",
          background: "var(--surface-overlay)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
          padding: "0.5rem 0.75rem",
          color: "var(--text)",
          fontFamily: "inherit",
          fontSize: "0.95rem",
        }}
      />
      <button
        type="button"
        onClick={() => void send()}
        disabled={busy || !body.trim()}
        style={{
          minWidth: "110px",
          background: "var(--brand)",
          color: "#000",
          border: "none",
          borderRadius: "var(--radius)",
          padding: "0.5rem 1rem",
          fontWeight: 600,
          cursor: busy || !body.trim() ? "not-allowed" : "pointer",
          opacity: busy || !body.trim() ? 0.6 : 1,
        }}
      >
        {busy ? "A enviar…" : "Enviar"}
      </button>
    </div>
  );
}
