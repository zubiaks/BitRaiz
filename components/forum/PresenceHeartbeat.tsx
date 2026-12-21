"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * BitRaiz — Heartbeat de presença no fórum.
 *
 * Faz ping a POST /api/forum/presenca a cada 60–90s para manter a sessão
 * como "online". Só envia quando a aba está visível (Page Visibility API)
 * para não gastar bateria em segundo plano.
 */

const PRESENCE_URL = "/api/forum/presenca";
const MIN_INTERVAL_MS = 60_000;
const MAX_INTERVAL_MS = 90_000;

function randomInterval(): number {
  return (
    Math.floor(Math.random() * (MAX_INTERVAL_MS - MIN_INTERVAL_MS)) +
    MIN_INTERVAL_MS
  );
}

export function PresenceHeartbeat() {
  const [sessionKey] = useState(
    () => crypto.randomUUID() + "-" + Date.now().toString(36),
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleRef = useRef<(() => void) | null>(null);

  const runTick = useCallback(async () => {
    if (document.visibilityState !== "visible") {
      if (scheduleRef.current) scheduleRef.current();
      return;
    }
    try {
      await fetch(PRESENCE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ sessionKey }),
      });
    } catch {
      // Falha silenciosa: presença é um enriquecimento.
    } finally {
      if (scheduleRef.current) scheduleRef.current();
    }
  }, [sessionKey]);

  useEffect(() => {
    const scheduleNext = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        void runTick();
      }, randomInterval());
    };

    scheduleRef.current = scheduleNext;

    void runTick();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void runTick();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [runTick, sessionKey]);

  return null;
}
