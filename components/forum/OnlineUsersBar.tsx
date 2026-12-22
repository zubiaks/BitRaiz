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

type PresencePayload = {
  registados: number;
  visitantes: number;
  utilizadores: string[];
};

export function OnlineUsersBar() {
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
        {utilizadores.map((nick) => (
          <li key={nick} className={styles.onlineBarNick}>
            <span className={styles.onlineBarDot} aria-hidden="true" />
            {nick}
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
    </aside>
  );
}
