"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { BbCodeRenderer } from "@/components/forum/BbCodeRenderer";
import {
  FORUM_CATEGORIES,
  FORUM_CATEGORY_LABELS,
  type ForumCategory,
} from "@/lib/forum/types";
import styles from "./Forum.module.css";

const BBCODE_ACTIONS: ReadonlyArray<{
  label: string;
  open: string;
  close: string;
  title: string;
}> = [
  { label: "B", open: "[b]", close: "[/b]", title: "Negrito" },
  { label: "I", open: "[i]", close: "[/i]", title: "Itálico" },
  { label: "U", open: "[u]", close: "[/u]", title: "Sublinhado" },
  { label: "S", open: "[s]", close: "[/s]", title: "Riscado" },
  { label: "Cor", open: "[color=#2563eb]", close: "[/color]", title: "Cor" },
  { label: "Quote", open: "[quote]", close: "[/quote]", title: "Citação" },
  {
    label: "Spoiler",
    open: "[spoiler=Detalhes]",
    close: "[/spoiler]",
    title: "Spoiler",
  },
  {
    label: "Code",
    open: "[code=bash]\n",
    close: "\n[/code]",
    title: "Bloco de código",
  },
  {
    label: "Lista",
    open: "[list]\n[*]Item 1\n[*]Item 2\n[/list]",
    close: "",
    title: "Lista",
  },
  {
    label: "URL",
    open: "[url=https://]",
    close: "texto[/url]",
    title: "Ligação",
  },
];

export default function ForumComposer({
  defaultCategory = "redes",
}: {
  defaultCategory?: ForumCategory;
}) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const categoryId = useId();
  const authorId = useId();
  const tagsId = useId();
  const bodyId = useId();

  const [category, setCategory] = useState<ForumCategory>(defaultCategory);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function insertBbCode(open: string, close: string) {
    const el = textareaRef.current;
    if (!el) {
      setBody((prev) => `${prev}${open}${close}`);
      return;
    }

    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const selected = body.slice(start, end);
    const next = `${body.slice(0, start)}${open}${selected}${close}${body.slice(end)}`;
    setBody(next);
    setTab("edit");

    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + open.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title,
          author: author || undefined,
          body,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        thread?: { slug: string };
      };
      if (!response.ok || !data.thread) {
        setError(data.error ?? "Não foi possível publicar o tópico.");
        return;
      }
      setTitle("");
      setBody("");
      setTags("");
      router.push(`/forum/${encodeURIComponent(data.thread.slug)}`);
      router.refresh();
    } catch {
      setError("Erro de rede ao publicar.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={styles.composerBox}>
      <div className={styles.editorHeader}>
        <strong>Abrir novo tópico</strong>
        <small>Suporta BBCode ([code], [quote], [spoiler], [url])</small>
      </div>

      <div className={styles.composerGrid}>
        <label>
          <span className={styles.statBox && undefined}>Categoria</span>
          <select
            id={categoryId}
            className={styles.select}
            value={category}
            onChange={(e) => setCategory(e.target.value as ForumCategory)}
          >
            {FORUM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {FORUM_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Autor (opcional)</span>
          <input
            id={authorId}
            className={styles.input}
            type="text"
            placeholder="Ex.: Ricardo"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
        </label>

        <label>
          <span>Etiquetas</span>
          <input
            id={tagsId}
            className={styles.input}
            type="text"
            placeholder="vlan, dns, ssh"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </label>
      </div>

      <label>
        <span>Título</span>
        <input
          id={titleId}
          className={styles.input}
          type="text"
          placeholder="Título curto e objetivo"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </label>

      <div>
        <div className={styles.editorHeader}>
          <div
            className={styles.toolbarButtons}
            role="toolbar"
            aria-label="Formatação BBCode"
          >
            {BBCODE_ACTIONS.map((action) => (
              <button
                key={action.title}
                type="button"
                title={action.title}
                className={`${styles.btn} ${styles.btnSmall}`}
                onClick={() => insertBbCode(action.open, action.close)}
              >
                {action.label}
              </button>
            ))}
          </div>

          <div
            className={styles.tabs}
            role="tablist"
            aria-label="Modo do editor"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "edit"}
              className={`${styles.btn} ${styles.btnSmall} ${tab === "edit" ? styles.btnPrimary : ""}`}
              onClick={() => setTab("edit")}
            >
              Editar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "preview"}
              className={`${styles.btn} ${styles.btnSmall} ${tab === "preview" ? styles.btnPrimary : ""}`}
              onClick={() => setTab("preview")}
            >
              Pré-visualizar
            </button>
          </div>
        </div>

        {tab === "edit" ? (
          <textarea
            ref={textareaRef}
            id={bodyId}
            rows={6}
            className={styles.textarea}
            placeholder="Descreve o contexto, comandos testados ou saída do laboratório..."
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
      </div>

      {error ? (
        <p role="alert" aria-live="assertive">
          {error}
        </p>
      ) : null}

      <div>
        <button
          type="submit"
          disabled={submitting}
          className={styles.btnPrimary}
        >
          {submitting ? "A publicar..." : "Publicar tópico"}
        </button>
      </div>
    </form>
  );
}
