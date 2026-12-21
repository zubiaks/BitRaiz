"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface BookmarkToggleProps {
  threadSlug: string;
  /** Quando o Server Component já resolveu a sessão, evita o *fetch* sonda. */
  authenticated?: boolean;
}

interface BookmarksPayload {
  bookmarks?: string[];
  bookmarked?: boolean;
}

export function BookmarkToggle({
  threadSlug,
  authenticated: authenticatedProp,
}: BookmarkToggleProps) {
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState<boolean | null>(
    authenticatedProp === undefined ? null : authenticatedProp,
  );
  const [bookmarked, setBookmarked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    if (authenticated === false) return;
    try {
      const res = await fetch(
        `/api/forum/bookmarks?threadSlug=${encodeURIComponent(threadSlug)}`,
        { cache: "no-store", credentials: "same-origin" },
      );

      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) return;

      const data = (await res.json()) as BookmarksPayload;
      setAuthenticated(true);
      setBookmarked(Boolean(data.bookmarked));
    } catch {
      // Falhas transitórias de rede não devem bloquear a leitura do tópico.
    }
  }, [threadSlug, authenticated]);

  useEffect(() => {
    if (authenticated === false) return;

    const timer = window.setTimeout(() => {
      void loadState();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadState, authenticated]);

  const handleToggle = async () => {
    if (busy) return;
    const nextBookmarked = !bookmarked;
    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/forum/bookmarks", {
        method: nextBookmarked ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ threadSlug }),
      });

      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }

      if (!res.ok) {
        setError("Não foi possível atualizar o guardado do tópico.");
        return;
      }

      const data = (await res.json()) as BookmarksPayload;
      setBookmarked(Boolean(data.bookmarked ?? nextBookmarked));
      await router.refresh();
    } catch {
      setError("Erro de rede ao guardar o guardado.");
    } finally {
      setBusy(false);
    }
  };

  if (authenticated === false) {
    return null;
  }

  return (
    <span
      style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}
    >
      <button
        type="button"
        aria-pressed={bookmarked}
        disabled={busy || authenticated === null}
        onClick={() => void handleToggle()}
        style={{
          fontSize: "0.8125rem",
          padding: "0.25rem 0.625rem",
          borderRadius: "0.375rem",
          border: "1px solid currentColor",
          opacity: busy ? 0.65 : 0.9,
          cursor: busy ? "wait" : "pointer",
        }}
      >
        {busy
          ? "A guardar..."
          : bookmarked
            ? "Remover dos guardados"
            : "Guardar tópico"}
      </button>
      {error && (
        <span role="status" style={{ fontSize: "0.75rem" }}>
          {error}
        </span>
      )}
    </span>
  );
}
