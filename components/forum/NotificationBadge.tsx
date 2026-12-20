/**
 * BitRaiz — Badge de notificações não lidas do fórum.
 *
 * Responsabilidade:
 * - Exibir a contagem de notificações não lidas (unreadCount) sem quebrar o SSR;
 * - Abrir um popover com a lista de notificações recentes;
 * - Marcar como lida individualmente ou todas de uma vez;
 * - Tratar 401 em silêncio (utilizador sem sessão não vê badge nem erros).
 *
 * Não depende de server component: é um componente cliente isolado que faz
 * fetch direto às rotas /api/forum/notificacoes.
 */

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

interface ForumNotificationItem {
  id: string;
  threadSlug: string;
  replyId?: string | null;
  kind: "reply" | "mention" | "moderation";
  readAt?: string | null;
  createdAt: string;
}

interface NotificationsPayload {
  notifications: ForumNotificationItem[];
  unreadCount: number;
}

function formatKindLabel(kind: ForumNotificationItem["kind"]): string {
  if (kind === "mention") return "Menção num tópico";
  if (kind === "moderation") return "Atualização de moderação";
  return "Nova resposta no tópico";
}

export function NotificationBadge() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<ForumNotificationItem[]>(
    [],
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/forum/notificacoes?limit=10", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        setUnreadCount(0);
        setNotifications([]);
        return;
      }
      if (!res.ok) return;

      const data = (await res.json()) as NotificationsPayload;
      setAuthenticated(true);
      setUnreadCount(
        typeof data.unreadCount === "number" ? data.unreadCount : 0,
      );
      setNotifications(
        Array.isArray(data.notifications) ? data.notifications : [],
      );
    } catch {
      // Falha transitória de rede não deve quebrar a barra de navegação.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadTimer = setTimeout(() => {
      void loadNotifications();
    }, 0);

    const onFocus = () => {
      const focusTimer = setTimeout(() => {
        void loadNotifications();
      }, 0);
      return () => clearTimeout(focusTimer);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        const visTimer = setTimeout(() => {
          void loadNotifications();
        }, 0);
        return () => clearTimeout(visTimer);
      }
      return undefined;
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(loadTimer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  const markOneRead = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/forum/notificacoes/ler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, readAt: new Date().toISOString() }
              : item,
          ),
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      const res = await fetch("/api/forum/notificacoes/ler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ all: true }),
      });
      if (res.ok) {
        const now = new Date().toISOString();
        setNotifications((prev) =>
          prev.map((item) => ({ ...item, readAt: item.readAt ?? now })),
        );
        setUnreadCount(0);
      }
    } finally {
      setMarkingAll(false);
    }
  };

  if (authenticated === false) {
    return null;
  }

  const badgeLabel =
    unreadCount > 0 ? `Notificações (${unreadCount} por ler)` : "Notificações";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={badgeLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-sm"
      >
        <span>Notificações</span>
        {unreadCount > 0 && (
          <span
            data-testid="unread-notifications-badge"
            className="rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notificações do fórum"
          className="absolute right-0 z-50 mt-2 w-80 rounded border bg-background p-3 shadow-md"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Notificações</h2>
            <button
              type="button"
              disabled={markingAll || unreadCount === 0}
              onClick={() => void markAllRead()}
              className="text-xs underline disabled:opacity-50"
            >
              {markingAll ? "A marcar..." : "Marcar todas como lidas"}
            </button>
          </div>

          {loading && notifications.length === 0 ? (
            <p className="text-xs opacity-75">A carregar...</p>
          ) : notifications.length === 0 ? (
            <p className="text-xs opacity-75">Sem notificações recentes.</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {notifications.map((item) => {
                const isUnread = !item.readAt;
                const href = item.replyId
                  ? `/forum/${item.threadSlug}#reply-${item.replyId}`
                  : `/forum/${item.threadSlug}`;

                return (
                  <li
                    key={item.id}
                    className={`rounded border p-2 text-xs ${isUnread ? "font-medium" : "opacity-75"}`}
                  >
                    <Link
                      href={href}
                      onClick={() => {
                        setOpen(false);
                        if (isUnread) void markOneRead(item.id);
                      }}
                      className="block hover:underline"
                    >
                      {formatKindLabel(item.kind)} — {item.threadSlug}
                    </Link>
                    {isUnread && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void markOneRead(item.id)}
                        className="mt-1 text-[11px] underline disabled:opacity-50"
                      >
                        {busyId === item.id
                          ? "A guardar..."
                          : "Marcar como lida"}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
