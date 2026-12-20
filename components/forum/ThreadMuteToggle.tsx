/**
 * BitRaiz — Alternar silenciar/reativar notificações de um tópico do fórum.
 *
 * Responsabilidade:
 * - Ler o estado inicial de mute do tópico via
 *   `GET /api/forum/notificacoes/preferencias?threadSlug=<slug>`;
 * - Persistir a alteração com
 *   `PATCH /api/forum/notificacoes/preferencias` ({ threadSlug, muted });
 * - Tratar 401 em silêncio: utilizadores sem sessão não veem o botão;
 * - Exibir um controlo discreto (aria-pressed) ao lado do cabeçalho do tópico.
 *
 * Quando o Server Component já conhece a sessão (p. ex. `/forum/[slug]`), pode
 * passar `authenticated` para evitar o *fetch* de sonda que devolve `401` para
 * quem não tem sessão — sem *flicker* nem pedido duplicado.
 *
 * É um componente cliente isolado: faz fetch direto às rotas da API e nunca
 * depende de dados do Server Component.
 */

"use client";

import { useCallback, useEffect, useState } from "react";

interface ThreadMuteToggleProps {
  threadSlug: string;
  /** Quando o Server Component já resolveu a sessão, evita o *fetch* sonda. */
  authenticated?: boolean;
}

interface PreferencesPayload {
  mutedThreads?: string[];
  isThreadMuted?: boolean;
}

export function ThreadMuteToggle({
  threadSlug,
  authenticated: authenticatedProp,
}: ThreadMuteToggleProps) {
  const [authenticated, setAuthenticated] = useState<boolean | null>(
    authenticatedProp === undefined ? null : authenticatedProp,
  );
  const [muted, setMuted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    if (authenticated === false) return;
    try {
      const params = new URLSearchParams({ threadSlug });
      const res = await fetch(
        `/api/forum/notificacoes/preferencias?${params.toString()}`,
        {
          cache: "no-store",
          credentials: "same-origin",
        },
      );

      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) return;

      const data = (await res.json()) as PreferencesPayload;
      setAuthenticated(true);
      if (typeof data.isThreadMuted === "boolean") {
        setMuted(data.isThreadMuted);
      } else if (Array.isArray(data.mutedThreads)) {
        setMuted(data.mutedThreads.includes(threadSlug));
      }
    } catch {
      // Falhas transitórias de rede não devem bloquear a leitura do tópico.
    }
  }, [threadSlug, authenticated]);

  useEffect(() => {
    // Se o servidor já disse que não há sessão, não há o que sondar.
    if (authenticated === false) return;

    const timer = window.setTimeout(() => {
      void loadState();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadState, authenticated]);

  const handleToggle = async () => {
    if (busy) return;
    const nextMuted = !muted;
    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/forum/notificacoes/preferencias", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ threadSlug, muted: nextMuted }),
      });

      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }

      if (!res.ok) {
        setError("Não foi possível atualizar as notificações deste tópico.");
        return;
      }

      const data = (await res.json()) as PreferencesPayload;
      if (typeof data.isThreadMuted === "boolean") {
        setMuted(data.isThreadMuted);
      } else if (Array.isArray(data.mutedThreads)) {
        setMuted(data.mutedThreads.includes(threadSlug));
      } else {
        setMuted(nextMuted);
      }
    } catch {
      setError("Erro de rede ao guardar a preferência.");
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
        aria-pressed={muted}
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
          : muted
            ? "Reativar notificações"
            : "Silenciar tópico"}
      </button>
      {error && (
        <span role="status" style={{ fontSize: "0.75rem" }}>
          {error}
        </span>
      )}
    </span>
  );
}
