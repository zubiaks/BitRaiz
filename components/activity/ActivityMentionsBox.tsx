/**
 * BitRaiz — Caixa de atividade e menções (@handle).
 *
 * Componente cliente que lista menções elegíveis para a sessão atual,
 * já filtradas no servidor (mutes, respostas ocultas, área). Cada item
 * navega para o tópico de origem via âncora. Suporta marcação como lida
 * com atualização otimista e reversão em erro.
 *
 * Quando usado dentro de um popover (p. ex. SiteHeader), fechar com
 * `Escape` devolve o foco ao gatilho através de `onClose`.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

type ActivityMention = {
  id: string;
  targetUserId: string;
  sourceType: "mention" | "reply_mention" | "thread_activity";
  sourceId: string;
  area: string;
  threadSlug: string;
  threadTitle: string;
  replyId: string | null;
  anchor: string | null;
  actor: {
    id: string;
    handle: string;
    displayName: string;
    avatarUrl: string | null;
  };
  excerpt: string;
  editedAt: string | null;
  createdAt: string;
  readAt: string | null;
};

type ActivityMentionsResult = {
  items: ActivityMention[];
  nextCursor: string | null;
  unreadCount: number;
  suppressed: {
    mutedThreads: number;
    hiddenReplies: number;
  };
};

type ActivityMentionsBoxProps = {
  /** Área para filtrar (wiki, forum, projetos, etc.). Opcional. */
  area?: string;
  /** Só menções não lidas. Padrão: false. */
  unreadOnly?: boolean;
  /** Limite de itens. Padrão: 20. */
  limit?: number;
  /** Callback quando o popover fecha (devolve foco ao gatilho). */
  onClose?: () => void;
  /** Classe CSS extra. */
  className?: string;
};

export function ActivityMentionsBox({
  area,
  unreadOnly = false,
  limit = 20,
  onClose,
  className,
}: ActivityMentionsBoxProps) {
  const [items, setItems] = useState<ActivityMention[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [suppressed, setSuppressed] = useState<{
    mutedThreads: number;
    hiddenReplies: number;
  }>({ mutedThreads: 0, hiddenReplies: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const nextCursorRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const fetchMentions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (area) params.set("area", area);
      if (unreadOnly) params.set("unreadOnly", "true");
      params.set("limit", String(limit));
      if (nextCursorRef.current) params.set("cursor", nextCursorRef.current);

      const res = await fetch(`/api/activity/mentions?${params.toString()}`, {
        cache: "no-store",
        credentials: "same-origin",
        headers: NO_STORE_HEADERS,
      });

      if (res.status === 401) {
        setError("Sessão expirada. Inicia sessão para ver as menções.");
        setLoading(false);
        return;
      }
      if (!res.ok) {
        setError("Não foi possível carregar as menções.");
        setLoading(false);
        return;
      }

      const data: ActivityMentionsResult = await res.json();
      setItems(data.items);
      setUnreadCount(data.unreadCount);
      setSuppressed(data.suppressed);
      nextCursorRef.current = data.nextCursor;
    } catch {
      setError("Erro de rede ao carregar as menções.");
    } finally {
      setLoading(false);
    }
  }, [area, unreadOnly, limit]);

  useEffect(() => {
    (async () => {
      await fetchMentions();
    })();
  }, [fetchMentions]);

  // Fecha o popover com Escape e devolve o foco ao gatilho.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose?.();
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleMarkRead = useCallback(async (mentionId: string) => {
    setBusyIds((prev) => new Set(prev).add(mentionId));

    // Otimista: marca como lida na UI imediatamente.
    setItems((current) =>
      current.map((m) =>
        m.id === mentionId ? { ...m, readAt: new Date().toISOString() } : m,
      ),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      const res = await fetch("/api/activity/mentions/read", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...NO_STORE_HEADERS },
        credentials: "same-origin",
        body: JSON.stringify({ ids: [mentionId] }),
      });

      if (res.status === 401) {
        throw new Error("unauthorized");
      }
      if (!res.ok) {
        throw new Error("server_error");
      }
    } catch {
      // Reversão otimista em erro.
      setItems((current) =>
        current.map((m) => (m.id === mentionId ? { ...m, readAt: null } : m)),
      );
      setUnreadCount((prev) => prev + 1);
      setError("Não foi possível marcar como lida. Tenta outra vez.");
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(mentionId);
        return next;
      });
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    try {
      const res = await fetch("/api/activity/mentions/read", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...NO_STORE_HEADERS },
        credentials: "same-origin",
        body: JSON.stringify({ markAllRead: true }),
      });

      if (res.status === 401) {
        throw new Error("unauthorized");
      }
      if (!res.ok) {
        throw new Error("server_error");
      }

      setItems((current) =>
        current.map((m) => ({ ...m, readAt: new Date().toISOString() })),
      );
      setUnreadCount(0);
    } catch {
      setError("Não foi possível marcar tudo como lida. Tenta outra vez.");
    }
  }, []);

  const itemAnchor = (m: ActivityMention) => {
    if (m.replyId && m.anchor) {
      return `/forum/${encodeURIComponent(m.threadSlug)}${m.anchor}`;
    }
    return `/forum/${encodeURIComponent(m.threadSlug)}`;
  };

  const hasContent = items.length > 0 || loading || error;

  return (
    <div
      ref={containerRef}
      className={className}
      role="region"
      aria-label="Atividade e menções"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        padding: "1rem",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        background: "var(--surface)",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
        <h2
          style={{
            margin: 0,
            fontSize: "1rem",
            fontWeight: 750,
            letterSpacing: "-0.01em",
            color: "var(--text)",
          }}
        >
          Atividade e menções
        </h2>
        {unreadCount > 0 && (
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              padding: "0.125rem 0.5rem",
              borderRadius: "999px",
              background: "var(--brand)",
              color: "var(--on-brand)",
              whiteSpace: "nowrap",
            }}
          >
            {unreadCount} nova{unreadCount !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {loading && !hasContent ? (
        <p
          style={{
            margin: "2rem 0",
            color: "var(--muted)",
            fontSize: "0.9rem",
          }}
        >
          A carregar menções…
        </p>
      ) : items.length === 0 && !loading ? (
        <div
          style={{
            padding: "2rem 1rem",
            textAlign: "center",
            color: "var(--muted)",
          }}
        >
          {suppressed.mutedThreads > 0 || suppressed.hiddenReplies > 0 ? (
            <>
              <p style={{ margin: "0 0 0.75rem", fontSize: "0.95rem" }}>
                Há menções em tópicos silenciados ou respostas ocultas que não
                aparecem aqui.
              </p>
              <Link
                href="/definicoes"
                style={{
                  color: "var(--link)",
                  textDecoration: "none",
                  fontSize: "0.9rem",
                }}
              >
                Gerir mutes e notificações →
              </Link>
            </>
          ) : (
            <p style={{ margin: 0, fontSize: "0.95rem" }}>Sem menções novas.</p>
          )}
        </div>
      ) : (
        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
          }}
        >
          {items.map((m) => (
            <li
              key={m.id}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "0.5rem",
                padding: "0.5rem 0.75rem",
                border: "1px solid var(--border-soft)",
                borderRadius: "var(--radius-sm)",
                background: m.readAt
                  ? "var(--surface-low)"
                  : "color-mix(in srgb, var(--brand) 8%, transparent)",
              }}
            >
              {m.actor.avatarUrl ? (
                <img
                  src={m.actor.avatarUrl}
                  alt=""
                  width={28}
                  height={28}
                  style={{
                    borderRadius: "999px",
                    background: "var(--surface-raised)",
                    flexShrink: 0,
                  }}
                />
              ) : (
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "999px",
                    background: "var(--surface-raised)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    fontSize: "0.85rem",
                    fontWeight: 700,
                    color: "var(--muted)",
                  }}
                >
                  {m.actor.displayName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <Link
                  href={itemAnchor(m)}
                  style={{
                    display: "block",
                    textDecoration: "none",
                    color: "var(--text)",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    marginBottom: "0.125rem",
                  }}
                >
                  {m.threadTitle}
                </Link>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.85rem",
                    color: "var(--muted)",
                    lineHeight: 1.4,
                  }}
                >
                  {m.excerpt}
                  {m.editedAt && (
                    <span style={{ marginLeft: "0.3rem", opacity: 0.7 }}>
                      (editado)
                    </span>
                  )}
                </p>
                <div
                  style={{
                    marginTop: "0.3rem",
                    fontSize: "0.75rem",
                    color: "var(--subtle)",
                  }}
                >
                  Por {m.actor.handle} · área {m.area}
                  {m.replyId ? ` · resposta #${m.replyId}` : ""}
                </div>
              </div>
              {!m.readAt && (
                <button
                  type="button"
                  onClick={() => void handleMarkRead(m.id)}
                  disabled={busyIds.has(m.id)}
                  aria-busy={busyIds.has(m.id)}
                  style={{
                    minHeight: "var(--control-height)",
                    padding: "0.25rem 0.75rem",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    border: "1px solid var(--brand)",
                    borderRadius: "var(--radius-sm)",
                    background: "transparent",
                    color: "var(--brand)",
                    cursor: busyIds.has(m.id) ? "wait" : "pointer",
                    flexShrink: 0,
                  }}
                >
                  {busyIds.has(m.id) ? "…" : "Lida"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 && unreadCount > 0 && (
        <button
          type="button"
          onClick={handleMarkAllRead}
          style={{
            minHeight: "var(--control-height)",
            padding: "0.25rem 0.75rem",
            fontSize: "0.85rem",
            fontWeight: 700,
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            background: "var(--surface-raised)",
            color: "var(--text)",
            cursor: "pointer",
            alignSelf: "flex-start",
          }}
        >
          Marcar tudo como lida
        </button>
      )}

      {error && !loading && (
        <p
          style={{
            margin: 0,
            padding: "0.5rem 0.75rem",
            border: "1px solid var(--danger)",
            borderRadius: "var(--radius-sm)",
            background: "color-mix(in srgb, var(--danger) 15%, transparent)",
            color: "var(--text)",
            fontSize: "0.85rem",
          }}
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
