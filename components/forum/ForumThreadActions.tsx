"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { BbCodeRenderer } from "@/components/forum/BbCodeRenderer";
import styles from "./Forum.module.css";

export default function ForumThreadActions({
  slug,
  initialResolved,
}: {
  slug: string;
  initialResolved: boolean;
}) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [resolved, setResolved] = useState(initialResolved);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function insertSnippet(open: string, close: string) {
    const el = textareaRef.current;
    if (!el) {
      setBody((prev) => `${prev}${open}${close}`);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const selected = body.slice(start, end);
    setBody(
      `${body.slice(0, start)}${open}${selected}${close}${body.slice(end)}`,
    );
    setTab("edit");
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + open.length + selected.length;
      el.setSelectionRange(pos, pos);
    });
  }

  async function toggleResolved() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/forum/${encodeURIComponent(slug)}`, {
        method: "PATCH",
      });
      if (!res.ok) {
        setError("Não foi possível alterar o estado do tópico.");
        return;
      }
      const data = (await res.json()) as { thread: { resolved: boolean } };
      setResolved(data.thread.resolved);
      router.refresh();
    } catch {
      setError("Erro de rede ao alterar o estado.");
    } finally {
      setBusy(false);
    }
  }

  async function onReply(event: React.FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/forum/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author: author || undefined, body }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Não foi possível publicar a resposta.");
        return;
      }
      setBody("");
      setTab("edit");
      router.refresh();
    } catch {
      setError("Erro de rede ao responder.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.actionsWrap}>
      <div>
        <button
          type="button"
          onClick={toggleResolved}
          disabled={busy}
          className={styles.btn}
        >
          {resolved ? "Reabrir tópico" : "Marcar como resolvido"}
        </button>
      </div>

      <form onSubmit={onReply} className={styles.composerBox}>
        <div className={styles.editorHeader}>
          <strong>Responder ao tópico</strong>
          <div className={styles.tabs}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSmall} ${tab === "edit" ? styles.btnPrimary : ""}`}
              onClick={() => setTab("edit")}
            >
              Editar
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSmall} ${tab === "preview" ? styles.btnPrimary : ""}`}
              onClick={() => setTab("preview")}
            >
              Pré-visualizar
            </button>
          </div>
        </div>

        <input
          type="text"
          className={styles.input}
          placeholder="O teu nome (opcional)"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />

        <div className={styles.toolbarButtons}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSmall}`}
            onClick={() => insertSnippet("[b]", "[/b]")}
          >
            B
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSmall}`}
            onClick={() => insertSnippet("[quote]", "[/quote]")}
          >
            Quote
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSmall}`}
            onClick={() => insertSnippet("[spoiler=Solução]", "[/spoiler]")}
          >
            Spoiler
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnSmall}`}
            onClick={() => insertSnippet("[code=bash]\n", "\n[/code]")}
          >
            Code
          </button>
        </div>

        {tab === "edit" ? (
          <textarea
            ref={textareaRef}
            rows={4}
            className={styles.textarea}
            placeholder="Escreve uma resposta útil para a turma..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
          />
        ) : (
          <div className={styles.previewBox} aria-live="polite">
            {body.trim() ? (
              <BbCodeRenderer source={body} />
            ) : (
              <p className={styles.threadExcerpt}>Nada para pré-visualizar.</p>
            )}
          </div>
        )}

        {error ? (
          <p role="alert" aria-live="assertive">
            {error}
          </p>
        ) : null}

        <div>
          <button type="submit" disabled={busy} className={styles.btnPrimary}>
            {busy ? "A enviar..." : "Responder"}
          </button>
        </div>
      </form>
    </div>
  );
}
