"use client";

import { useEffect, useRef, useState } from "react";

type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

type Props = {
  conversationId: string;
  currentUserId: string;
};

export default function MessageThread({ conversationId, currentUserId }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [renderTime, setRenderTime] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTimeout(() => setRenderTime(Date.now()), 0);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const response = await fetch(
          `/api/mensagens/${conversationId}?limit=50`,
          { cache: "no-store" },
        );
        if (!mounted) return;
        if (!response.ok) {
          setError("Não foi possível carregar as mensagens.");
          return;
        }
        const json = (await response.json()) as { messages: Message[] };
        if (!mounted) return;
        setMessages((json.messages ?? []).reverse());
      } catch {
        if (!mounted) return;
        setError("Sem ligação. Tenta novamente em instantes.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [conversationId]);

  // Marca as mensagens como lidas quando o thread monta.
  useEffect(() => {
    void fetch(`/api/mensagens/${conversationId}`, {
      method: "DELETE",
      cache: "no-store",
    }).catch(() => {});
  }, [conversationId]);

  useEffect(() => {
    void scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const relTime = (iso: string) => {
    const diff = renderTime - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "agora";
    if (m < 60) return `há ${m} min`;
    const h = Math.floor(m / 60);
    if (h < 24) return `há ${h} h`;
    const d = Math.floor(h / 24);
    return `há ${d} d`;
  };

  if (loading) {
    return <p role="status">A carregar mensagens…</p>;
  }

  if (error) {
    return <p className="error" role="alert">{error}</p>;
  }

  return (
    <div
      ref={scrollRef}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        padding: "1rem",
        background: "var(--surface)",
        maxHeight: "60vh",
        overflowY: "auto",
      }}
    >
      {messages.map((msg) => {
        const isMine = msg.senderId === currentUserId;
        return (
          <div
            key={msg.id}
            style={{
              display: "flex",
              justifyContent: isMine ? "flex-end" : "flex-start",
              marginBottom: "0.25rem",
            }}
          >
            <div
              style={{
                maxWidth: "70%",
                padding: "0.5rem 0.75rem",
                borderRadius: "var(--radius)",
                background: isMine ? "var(--brand)" : "var(--surface-raised)",
                color: isMine ? "#000" : "var(--text)",
                wordWrap: "break-word",
              }}
            >
              <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{msg.body}</p>
              <p
                style={{
                  margin: "0.25rem 0 0",
                  fontSize: "0.65rem",
                  opacity: 0.7,
                  textAlign: isMine ? "right" : "left",
                }}
              >
                {relTime(msg.createdAt)}
                {msg.readAt && !isMine ? " · lida" : ""}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
