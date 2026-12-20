/**
 * BitRaiz — Ações inline de moderação em /forum/[slug].
 *
 * Componente cliente para utilizadores com `forum:moderate`. Exibe botões
 * discretos de ocultar/restaurar resposta e bloquear/desbloquear tópico,
 * reutilizando `POST /api/admin/moderacao` e atualizando a página com
 * `router.refresh()` após cada ação.
 *
 * Nunca vaza conteúdo de replies ocultas: o Server Component já sanitiza o
 * `body` para não-moderadores; este componente só expõe ações sobre metadados
 * (id, slug, estado hidden/locked).
 */

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type ForumThreadForModeration = {
  id: string;
  slug: string;
  locked?: boolean;
};

type ForumReplyForModeration = {
  id: string;
  hidden?: boolean;
};

type ForumModerationActionsProps = {
  canModerate: boolean;
  thread: ForumThreadForModeration;
  replies: readonly ForumReplyForModeration[];
};

function callModeration(
  action: "lock_thread" | "unlock_thread" | "hide_reply" | "restore_reply",
  threadSlug: string,
  replyId?: string,
  reportId?: string,
) {
  return fetch("/api/admin/moderacao", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({
      action,
      threadSlug,
      ...(replyId ? { replyId } : {}),
      ...(reportId ? { reportId, resolveReport: true } : {}),
    }),
  });
}

export function ForumModerationActions({
  canModerate,
  thread,
  replies,
}: ForumModerationActionsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isBusy = (id: string) => busy === id;

  const moderate = async (
    action: "lock_thread" | "unlock_thread" | "hide_reply" | "restore_reply",
    id: string,
    replyId?: string,
    reportId?: string,
  ) => {
    setBusy(id);
    setError(null);
    try {
      const res = await callModeration(action, thread.slug, replyId, reportId);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Erro ${res.status}`);
        return;
      }
      await router.refresh();
    } catch {
      setError("Erro de rede ao executar ação de moderação.");
    } finally {
      setBusy(null);
    }
  };

  if (!canModerate) return null;

  return (
    <div className="moderation-actions" aria-label="Ações de moderação">
      {error && (
        <p className="error" style={{ color: "var(--destructive)" }}>
          {error}
        </p>
      )}

      <div className="thread-actions">
        <button
          type="button"
          disabled={isBusy(thread.id)}
          onClick={() =>
            void moderate(
              thread.locked ? "unlock_thread" : "lock_thread",
              thread.id,
            )
          }
        >
          {isBusy(thread.id)
            ? "…"
            : thread.locked
              ? "Desbloquear tópico"
              : "Bloquear tópico"}
        </button>
      </div>

      <ul className="reply-actions">
        {replies.map((reply) => {
          const isHidden = Boolean(reply.hidden);
          return (
            <li key={reply.id}>
              <button
                type="button"
                disabled={isBusy(reply.id)}
                onClick={() =>
                  void moderate(
                    isHidden ? "restore_reply" : "hide_reply",
                    thread.id,
                    reply.id,
                  )
                }
              >
                {isBusy(reply.id)
                  ? "…"
                  : isHidden
                    ? "Restaurar resposta"
                    : "Ocultar resposta"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
