"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface NotificationPreferences {
  notifyReplies?: boolean;
  notifyMentions?: boolean;
  notifyModeration?: boolean;
  mutedThreads?: string[];
}

interface PreferencesPayload extends NotificationPreferences {
  isThreadMuted?: boolean;
}

type PreferenceKey = "notifyReplies" | "notifyMentions" | "notifyModeration";

const PREFERENCE_LABELS: Record<PreferenceKey, string> = {
  notifyReplies: "Notificar sobre respostas aos meus tópicos",
  notifyMentions: "Notificar quando me mencionam (@handle)",
  notifyModeration:
    "Notificar sobre moderação (tópico bloqueado, resposta ocultada)",
};

export default function NotificationPreferences() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    notifyReplies: true,
    notifyMentions: true,
    notifyModeration: true,
    mutedThreads: [],
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch("/api/forum/notificacoes/preferencias", {
        cache: "no-store",
        credentials: "same-origin",
      });

      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) return;

      const data = (await res.json()) as PreferencesPayload;
      setAuthenticated(true);
      setPrefs({
        notifyReplies: data.notifyReplies ?? true,
        notifyMentions: data.notifyMentions ?? true,
        notifyModeration: data.notifyModeration ?? true,
        mutedThreads: Array.isArray(data.mutedThreads) ? data.mutedThreads : [],
      });
    } catch {
      // Falhas transitórias de rede não bloqueiam a leitura das preferências.
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadState();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadState]);

  const updatePreference = useCallback(
    async (key: PreferenceKey, nextValue: boolean) => {
      setBusy(key);
      setError(null);
      try {
        const res = await fetch("/api/forum/notificacoes/preferencias", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ [key]: nextValue }),
        });

        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }

        if (!res.ok) {
          setError("Não foi possível guardar a preferência de notificações.");
          return;
        }

        const data = (await res.json()) as PreferencesPayload;
        setPrefs((current) => ({
          ...current,
          [key]: data[key] ?? nextValue,
          mutedThreads: Array.isArray(data.mutedThreads)
            ? data.mutedThreads
            : (current.mutedThreads ?? []),
        }));
      } catch {
        setError("Erro de rede ao guardar a preferência.");
      } finally {
        setBusy(null);
      }
    },
    [],
  );

  const toggleMute = useCallback(
    async (threadSlug: string, currentlyMuted: boolean) => {
      setBusy(`mute:${threadSlug}`);
      setError(null);
      try {
        const res = await fetch("/api/forum/notificacoes/preferencias", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ threadSlug, muted: !currentlyMuted }),
        });

        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }

        if (!res.ok) {
          setError("Não foi possível atualizar o silenciamento do tópico.");
          return;
        }

        const data = (await res.json()) as PreferencesPayload;
        setPrefs((current) => ({
          ...current,
          mutedThreads: Array.isArray(data.mutedThreads)
            ? data.mutedThreads
            : (current.mutedThreads ?? []).filter((s) => s !== threadSlug),
        }));
      } catch {
        setError("Erro de rede ao atualizar o silenciamento.");
      } finally {
        setBusy(null);
      }
    },
    [],
  );

  if (authenticated === false) {
    return null;
  }

  return (
    <section
      aria-labelledby="definicoes-notificacoes"
      style={{ display: "grid", gap: "1rem", marginTop: "0.5rem" }}
    >
      <h2 id="definicoes-notificacoes" style={{ fontWeight: 600 }}>
        Notificações do fórum
      </h2>
      <p className="note" style={{ margin: 0 }}>
        Escolhe que tipo de notificações recebes e em que tópicos as queres
        silenciar.
      </p>

      {error && (
        <p className="error" role="status" style={{ margin: 0 }}>
          {error}
        </p>
      )}

      <fieldset
        disabled={authenticated === null || busy !== null}
        style={{ display: "grid", gap: "0.75rem" }}
      >
        <legend style={{ fontWeight: 600 }}>Tipos de notificação</legend>
        {Object.entries(PREFERENCE_LABELS).map(([key, label]) => {
          const preferenceKey = key as PreferenceKey;
          const value = prefs[preferenceKey] ?? true;
          const isBusy = busy === preferenceKey;
          return (
            <label
              key={key}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <input
                type="checkbox"
                checked={value}
                onChange={() => void updatePreference(preferenceKey, !value)}
                disabled={isBusy}
              />
              <span>{label}</span>
            </label>
          );
        })}
      </fieldset>

      <fieldset
        disabled={authenticated === null || busy !== null}
        style={{ display: "grid", gap: "0.75rem", marginTop: "0.5rem" }}
      >
        <legend style={{ fontWeight: 600 }}>Tópicos silenciados</legend>
        {(prefs.mutedThreads ?? []).length === 0 ? (
          <p className="note" style={{ margin: 0 }}>
            Não tens nenhum tópico silenciado.
          </p>
        ) : (
          <ul
            style={{
              display: "grid",
              gap: "0.5rem",
              margin: 0,
              paddingLeft: 0,
              listStyle: "none",
            }}
          >
            {(prefs.mutedThreads ?? []).map((threadSlug) => {
              const isBusy = busy === `mute:${threadSlug}`;
              return (
                <li
                  key={threadSlug}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    flexWrap: "wrap",
                  }}
                >
                  <Link
                    href={`/forum/${threadSlug}`}
                    style={{
                      flex: 1,
                      textDecoration: "none",
                      color: "inherit",
                    }}
                  >
                    {threadSlug}
                  </Link>
                  <button
                    type="button"
                    onClick={() => void toggleMute(threadSlug, true)}
                    disabled={isBusy}
                    style={{
                      fontSize: "0.8125rem",
                      padding: "0.2rem 0.5rem",
                      borderRadius: "0.25rem",
                      border: "1px solid currentColor",
                      opacity: isBusy ? 0.65 : 1,
                      cursor: isBusy ? "wait" : "pointer",
                    }}
                  >
                    {isBusy ? "A guardar…" : "Reativar notificações"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>
    </section>
  );
}
