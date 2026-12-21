"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type ThreadAuthorActionsProps = {
  threadSlug: string;
  threadAuthorId: string | null;
  authenticated: boolean;
  editedAt: string | null;
  deletedByAuthorAt: string | null;
  onDelete?: () => void;
};

export default function ThreadAuthorActions({
  threadSlug,
  threadAuthorId,
  authenticated,
  editedAt,
  deletedByAuthorAt,
}: ThreadAuthorActionsProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const draftRef = useRef<HTMLTextAreaElement | null>(null);

  const isAuthor = authenticated && threadAuthorId != null;

  const save = useCallback(
    async (nextBody: string) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(`/api/forum/${threadSlug}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ body: nextBody }),
        });

        if (res.status === 401) {
          setError("Sessão expirada. Inicie sessão novamente.");
          return;
        }
        if (res.status === 403) {
          setError("Sem permissão para editar este tópico.");
          return;
        }
        if (!res.ok) {
          setError("Não foi possível guardar a alteração.");
          return;
        }

        setEditing(false);
        await router.refresh();
      } catch {
        setError("Erro de rede ao guardar a alteração.");
      } finally {
        setBusy(false);
      }
    },
    [threadSlug, router],
  );

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/forum/${threadSlug}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      if (res.status === 401) {
        setError("Sessão expirada. Inicie sessão novamente.");
        return;
      }
      if (res.status === 403) {
        setError("Sem permissão para remover este tópico.");
        return;
      }
      if (!res.ok) {
        setError("Não foi possível remover o tópico.");
        return;
      }

      await router.refresh();
    } catch {
      setError("Erro de rede ao remover o tópico.");
    } finally {
      setBusy(false);
    }
  };

  if (deletedByAuthorAt) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.5rem",
          borderRadius: "0.25rem",
          background: "var(--muted)",
        }}
      >
        <span
          role="status"
          aria-live="polite"
          style={{ fontSize: "0.875rem", color: "var(--muted-foreground)" }}
        >
          Mensagem removida pelo autor
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        flexWrap: "wrap",
      }}
    >
      {editedAt && (
        <span
          style={{
            fontSize: "0.75rem",
            padding: "0.1rem 0.4rem",
            borderRadius: "0.25rem",
            background: "var(--muted)",
            color: "var(--muted-foreground)",
          }}
        >
          Editado
        </span>
      )}

      {error && (
        <span
          role="status"
          aria-live="assertive"
          style={{
            fontSize: "0.75rem",
            padding: "0.1rem 0.4rem",
            borderRadius: "0.25rem",
            background: "var(--destructive)",
            color: "var(--destructive-foreground)",
          }}
        >
          {error}
        </span>
      )}

      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const textarea = draftRef.current;
            if (!textarea) return;
            void save(textarea.value.trim());
          }}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          <textarea
            ref={draftRef}
            defaultValue=""
            minLength={10}
            maxLength={4000}
            rows={3}
            style={{
              minWidth: "200px",
              padding: "0.4rem",
              borderRadius: "0.25rem",
              border: "1px solid currentColor",
              fontSize: "0.875rem",
            }}
            required
          />
          <button
            type="submit"
            disabled={busy}
            style={{
              fontSize: "0.8125rem",
              padding: "0.4rem 0.8rem",
              borderRadius: "0.25rem",
              border: "1px solid currentColor",
              cursor: busy ? "wait" : "pointer",
              opacity: busy ? 0.65 : 1,
            }}
          >
            Guardar
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            disabled={busy}
            style={{
              fontSize: "0.8125rem",
              padding: "0.4rem 0.8rem",
              borderRadius: "0.25rem",
              border: "1px solid currentColor",
              cursor: busy ? "wait" : "pointer",
              opacity: busy ? 0.65 : 1,
            }}
          >
            Cancelar
          </button>
        </form>
      ) : (
        <>
          <button
            type="button"
            disabled={!isAuthor || busy}
            onClick={() => {
              setEditing(true);
              setError(null);
            }}
            style={{
              fontSize: "0.8125rem",
              padding: "0.4rem 0.8rem",
              borderRadius: "0.25rem",
              border: "1px solid currentColor",
              cursor: isAuthor ? "pointer" : "not-allowed",
              opacity: !isAuthor || busy ? 0.65 : 1,
            }}
          >
            Editar
          </button>
          <button
            type="button"
            disabled={!isAuthor || busy}
            onClick={() => {
              if (
                window.confirm(
                  "Tem a certeza que deseja remover este tópico? O conteúdo será substituído por um aviso neutro.",
                )
              ) {
                void remove();
              }
            }}
            style={{
              fontSize: "0.8125rem",
              padding: "0.4rem 0.8rem",
              borderRadius: "0.25rem",
              border: "1px solid currentColor",
              cursor: isAuthor ? "pointer" : "not-allowed",
              opacity: !isAuthor || busy ? 0.65 : 1,
            }}
          >
            Remover
          </button>
        </>
      )}
    </div>
  );
}
