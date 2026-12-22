"use client";

/**
 * BitRaiz — Barra de utilizadores online no fórum.
 *
 * Largura fixa, altura dinâmica: cresce verticalmente à medida que mais
 * utilizadores estão online. Polling leve a cada 30s.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "@/components/forum/Forum.module.css";

const PRESENCE_URL = "/api/forum/presenca";
const POLL_MS = 30_000;

type OnlineUser = {
  nick: string;
  userId: string;
  color: string;
};

type CurrentUser = {
  id: string;
  handle: string;
};

type PresencePayload = {
  registados: number;
  visitantes: number;
  utilizadores: OnlineUser[];
  currentUser: CurrentUser | null;
};

export function OnlineUsersBar({
  currentUser,
}: {
  currentUser?: CurrentUser | null;
} = {}) {
  const [presence, setPresence] = useState<PresencePayload | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleRef = useRef<(() => void) | null>(null);

  const fetchPresence = useCallback(async () => {
    try {
      const res = await fetch(PRESENCE_URL, {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const json = (await res.json()) as PresencePayload;
      setPresence(json);
    } catch {
      // Falha silenciosa: presença é um enriquecimento.
    }
  }, []);

  const scheduleNext = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void fetchPresence();
      if (scheduleRef.current) scheduleRef.current();
    }, POLL_MS);
  }, [fetchPresence]);

  useEffect(() => {
    scheduleRef.current = scheduleNext;

    const init = setTimeout(() => {
      void fetchPresence();
    }, 0);

    scheduleNext();

    return () => {
      clearTimeout(init);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [fetchPresence, scheduleNext]);

  if (!presence) return null;

  const { registados, visitantes, utilizadores } = presence;
  const me = currentUser ?? presence.currentUser ?? null;
  const meId = me?.id ?? null;

  const COLOR_LABELS: Record<string, string> = {
    "#3b82f6": "membro",
    "#10b981": "moderador",
    "#a855f7": "desenvolvedor",
    "#f59e0b": "colaborador",
    "#ef4444": "fundador",
    "#ec4899": "designer",
    "#6366f1": "suporte",
    "#06b6d4": "embaixador",
  };

  return (
    <aside className={styles.onlineBar} aria-label="Utilizadores online">
      <div className={styles.onlineBarHead}>
        <span className={styles.onlineBarLabel}>Online agora</span>
        <span className={styles.onlineBarCount}>
          {registados} registado{registados !== 1 ? "s" : ""}{" "}
          {visitantes > 0
            ? `· ${visitantes} visitante${visitantes !== 1 ? "s" : ""}`
            : ""}
        </span>
      </div>
      <ul className={styles.onlineBarList}>
        {utilizadores.map((user) => (
          <li
            key={user.userId}
            className={styles.onlineBarNick}
            style={{ color: user.color }}
            title={user.userId === meId ? "Tu" : user.nick}
          >
            <span
              className={styles.onlineBarDot}
              style={{ background: user.color }}
              aria-hidden="true"
            />
            {user.userId === meId ? (
              <span className={styles.onlineBarMe}>{user.nick}</span>
            ) : (
              user.nick
            )}
          </li>
        ))}
        {utilizadores.length === 0 && registados === 0 && (
          <li className={styles.onlineBarEmpty}>
            <span
              className={styles.onlineBarDot}
              style={{ background: "var(--muted)" }}
              aria-hidden="true"
            />
            Sem utilizadores registados online
          </li>
        )}
      </ul>
      {visitantes > 0 && registados === 0 && (
        <p className={styles.onlineBarVisitors}>
          {visitantes} visitante{visitantes !== 1 ? "s" : ""} a ler
        </p>
      )}
      {utilizadores.length > 0 && (
        <details className={styles.onlineBarGlossary}>
          <summary>Cores dos utilizadores</summary>
          <ul className={styles.onlineBarGlossaryList}>
            {Object.entries(COLOR_LABELS).map(([color, label]) => (
              <li key={color} className={styles.onlineBarGlossaryItem}>
                <span
                  className={styles.onlineBarDot}
                  style={{ background: color }}
                  aria-hidden="true"
                />
                {label}
              </li>
            ))}
          </ul>
        </details>
      )}
    </aside>
  );
}
