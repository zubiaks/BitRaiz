"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./NotificationBell.module.css";

type Notification = {
  id: string;
  kind: "reply" | "mention" | "moderation" | "solution";
  threadSlug: string;
  replyId: string | null;
  actorUserId: string | null;
  readAt: string | null;
  createdAt: string;
};

export default function NotificationBell({
  initialUnread,
}: {
  initialUnread: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/forum/notificacoes?limit=10`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setNotifications(data.notifications ?? []);
          setUnread(data.unreadCount ?? 0);
        }
      } catch {
        // ignora
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function markRead(id: string) {
    setLoading(true);
    try {
      await fetch("/api/forum/notificacoes/ler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setUnread((prev) => Math.max(0, prev - 1));
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, readAt: new Date().toISOString() } : n,
        ),
      );
    } catch {
      // ignora
    } finally {
      setLoading(false);
    }
  }

  async function markAllRead() {
    setLoading(true);
    try {
      await fetch("/api/forum/notificacoes/ler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      setUnread(0);
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: new Date().toISOString() })),
      );
    } catch {
      // ignora
    } finally {
      setLoading(false);
    }
  }

  function goToThread(notification: Notification, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    void markRead(notification.id);
    setOpen(false);
    const href = `/forum/${encodeURIComponent(notification.threadSlug)}`;
    if (notification.replyId) {
      router.push(`${href}#reply-${notification.replyId}`);
    } else {
      router.push(href);
    }
  }

  function kindLabel(kind: string) {
    switch (kind) {
      case "solution":
        return "Sua resposta foi marcada como solução";
      case "mention":
        return "Te mencionou";
      case "moderation":
        return "Moderação";
      default:
        return "Respondeu ao seu tópico";
    }
  }

  return (
    <div className={styles.wrapper} style={{ position: "relative" }}>
      <button
        type="button"
        className={styles.bell}
        aria-label={`Notificações (${unread} não lidas)`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={styles.icon} aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </span>
        {unread > 0 && <span className={styles.badge}>{unread}</span>}
      </button>

      {open && (
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <span className={styles.panelTitle}>Notificações</span>
            {unread > 0 && (
              <button
                type="button"
                className={styles.markAll}
                onClick={markAllRead}
              >
                Marcar tudo como lido
              </button>
            )}
          </div>

          {loading ? (
            <div className={styles.loading}>A carregar...</div>
          ) : notifications.length === 0 ? (
            <div className={styles.empty}>Sem notificações recentes.</div>
          ) : (
            <ul className={styles.list}>
              {notifications.map((n) => {
                const unreadItem = !n.readAt;
                return (
                  <li
                    key={n.id}
                    className={`${styles.item} ${unreadItem ? styles.itemUnread : ""}`}
                  >
                    <button
                      type="button"
                      className={styles.itemLink}
                      onClick={(e) => goToThread(n, e)}
                    >
                      <span className={styles.itemKind}>
                        {kindLabel(n.kind)}
                      </span>
                      <span className={styles.itemTime}>
                        {new Date(n.createdAt).toLocaleString("pt-PT", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </button>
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
