"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { FORUM_LIMITS } from "@/lib/forum/types";
import { buildImageMarkdown, insertAtCursor } from "@/lib/forum/editor";
import { useForumImageUpload } from "./useForumImageUpload";
import styles from "./Forum.module.css";

const DRAFT_STORAGE_KEY = "bitraiz:forum-composer-draft:v4";
const DRAFT_EVENT_NAME = "bitraiz:forum-composer-draft-change:v4";

const QUICK_TAGS = ["ajuda", "dica", "duvida", "geral"] as const;

type SnippetAction = {
  label: string;
  title: string;
  open: string;
  close: string;
  placeholder: string;
};

const SNIPPETS: readonly SnippetAction[] = [
  {
    label: "B",
    title: "Negrito",
    open: "**",
    close: "**",
    placeholder: "texto",
  },
  { label: "I", title: "Itálico", open: "*", close: "*", placeholder: "texto" },
  {
    label: "Code",
    title: "Código",
    open: "```\n",
    close: "\n```",
    placeholder: "código",
  },
  {
    label: "Quote",
    title: "Citação",
    open: "> ",
    close: "",
    placeholder: "citação",
  },
  {
    label: "Link",
    title: "Ligação",
    open: "[",
    close: "](url)",
    placeholder: "texto",
  },
];

function readStoredDraft(): {
  title: string;
  body: string;
  tagsText: string;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      title?: string;
      body?: string;
      tagsText?: string;
    };
    if (!parsed.body && !parsed.title) return null;
    return {
      title: parsed.title ?? "",
      body: parsed.body ?? "",
      tagsText: parsed.tagsText ?? "",
    };
  } catch {
    return null;
  }
}

function subscribeDraftStore(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === DRAFT_STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(DRAFT_EVENT_NAME, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(DRAFT_EVENT_NAME, callback);
  };
}

function notifyDraftStoreChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(DRAFT_EVENT_NAME));
}

export default function ForumComposer({
  defaultCategoryId,
  defaultTitle,
  taxonomy,
}: {
  defaultCategoryId?: string;
  defaultTitle?: string;
  taxonomy?: {
    sections: {
      id: string;
      title: string;
      categories: {
        id: string;
        slug: string;
        name: string;
        description: string | null;
      }[];
    }[];
    prefixes: {
      id: string;
      slug: string;
      label: string;
      colorToken: string | null;
    }[];
  };
}) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const {
    uploadFile,
    uploading,
    error: uploadError,
    clearError,
  } = useForumImageUpload();

  const [categoryId, setCategoryId] = useState<string>(defaultCategoryId ?? "");
  const [prefixId, setPrefixId] = useState<string | null>(null);
  const [title, setTitle] = useState(defaultTitle ?? "");
  const [suggestionData, setSuggestionData] = useState<{
    q: string;
    items: {
      id: string;
      shortId: number | null;
      slug: string;
      title: string;
    }[];
  }>({ q: "", items: [] });
  const [tagsText, setTagsText] = useState("");
  const [body, setBody] = useState("");
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [draftDismissed, setDraftDismissed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [uploadedImageKeys, setUploadedImageKeys] = useState<string[]>([]);

  useEffect(() => {
    const trimmed = title.trim();
    if (trimmed.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/forum/search?q=${encodeURIComponent(trimmed)}&limit=5`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          items: {
            id: string;
            shortId: number | null;
            slug: string;
            title: string;
          }[];
        };
        setSuggestionData({ q: trimmed, items: data.items ?? [] });
      } catch {
        // ignora falhas de sugestão; o tópico pode ser publicado de qualquer forma
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title]);

  const hasDraftInStorage = useSyncExternalStore(
    subscribeDraftStore,
    () => Boolean(readStoredDraft()),
    () => false,
  );
  const hasSavedDraft = hasDraftInStorage && !draftDismissed;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (!title.trim() && !body.trim()) return;
        window.localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ title, body, tagsText }),
        );
        setDraftSavedAt(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
        setDraftDismissed(false);
        notifyDraftStoreChange();
      } catch {
        // ignora
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [title, body, tagsText]);

  function restoreDraft() {
    const parsed = readStoredDraft();
    if (!parsed) return;
    setTitle(parsed.title);
    setBody(parsed.body);
    setTagsText(parsed.tagsText);
    setDraftSavedAt("Rascunho restaurado");
    setDraftDismissed(true);
  }

  function applySnippet(snippet: SnippetAction) {
    const el = textareaRef.current;
    if (!el) {
      setBody(
        (prev) =>
          `${prev}${snippet.open}${snippet.placeholder}${snippet.close}`,
      );
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const selected = body.slice(start, end) || snippet.placeholder;
    const next = `${body.slice(0, start)}${snippet.open}${selected}${snippet.close}${body.slice(end)}`;
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + snippet.open.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  }

  async function insertFiles(files: FileList | null) {
    const list = Array.from(files ?? []).filter((file) =>
      file.type.startsWith("image/"),
    );
    if ((files?.length ?? 0) > list.length) {
      setError("Só imagens são permitidas.");
      return;
    }
    if (list.length === 0) return;

    const el = textareaRef.current;
    let start = el?.selectionStart ?? body.length;
    let end = el?.selectionEnd ?? body.length;
    let current = body;
    const inserted: string[] = [];

    for (const file of list) {
      const result = await uploadFile(file);
      if (!result) continue;
      const markdown = buildImageMarkdown(result.url, "imagem");
      inserted.push(markdown);
      const insertion = insertAtCursor(current, start, end, markdown);
      current = insertion.value;
      start = insertion.selectionStart;
      end = insertion.selectionStart;
      setUploadedImageKeys((prev) => [...prev, result.key]);
    }

    if (inserted.length === 0) return;

    setBody(current);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start, end);
    });
  }

  function handlePaste(event: React.ClipboardEvent<HTMLTextAreaElement>) {
    const files = event.clipboardData?.files;
    if (!files || files.length === 0) return;
    event.preventDefault();
    clearError();
    void insertFiles(files);
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDragging(true);
  }

  function handleDragLeave() {
    setDragging(false);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    clearError();
    void insertFiles(event.dataTransfer.files);
  }

  function toggleTag(tag: string) {
    const current = tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase().slice(0, FORUM_LIMITS.tagMaxLength))
      .filter(Boolean);
    if (current.includes(tag)) {
      setTagsText(current.filter((t) => t !== tag).join(", "));
      return;
    }
    if (current.length >= FORUM_LIMITS.tagsMax) return;
    setTagsText([...current, tag].join(", "));
  }

  function clearDraft() {
    setTitle("");
    setBody("");
    setTagsText("");
    setDraftSavedAt(null);
    setDraftDismissed(true);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      notifyDraftStoreChange();
    } catch {
      // ignora
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (cleanTitle.length < FORUM_LIMITS.titleMin) {
      setError(
        `O título precisa de pelo menos ${FORUM_LIMITS.titleMin} caracteres.`,
      );
      return;
    }
    if (cleanBody.length < FORUM_LIMITS.bodyMin) {
      setError(`Escreve pelo menos ${FORUM_LIMITS.bodyMin} caracteres.`);
      return;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase().slice(0, FORUM_LIMITS.tagMaxLength))
      .filter(Boolean)
      .slice(0, FORUM_LIMITS.tagsMax);

    setSubmitting(true);
    try {
      const res = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cleanTitle,
          categoryId,
          prefixId,
          tags,
          body: cleanBody,
          mediaKeys: uploadedImageKeys,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? `Erro ao publicar (${res.status}).`);
        return;
      }

      clearDraft();
      setUploadedImageKeys([]);
      setStatusMsg("Publicado.");
      router.refresh();
    } catch {
      setError("Falha de rede ao publicar.");
    } finally {
      setSubmitting(false);
    }
  }

  const activeTags = new Set(
    tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  );

  return (
    <section
      id="forum-composer"
      className={styles.composerBox}
      aria-label="Novo tópico"
    >
      <div style={{ marginBottom: "0.75rem" }}>
        <strong>Novo tópico</strong>
        {draftSavedAt ? (
          <span
            style={{ marginLeft: "0.35rem", fontSize: "0.78rem", opacity: 0.7 }}
          >
            {draftSavedAt}
          </span>
        ) : null}
        {hasSavedDraft && !body.trim() ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            style={{ marginLeft: "0.35rem", fontSize: "0.78rem" }}
            onClick={restoreDraft}
          >
            Restaurar rascunho
          </button>
        ) : null}
      </div>

      <form
        onSubmit={handleSubmit}
        className={styles.composerBox}
        style={{ marginTop: 0, border: 0, padding: 0 }}
      >
        <div
          style={{
            display: "grid",
            gap: "0.75rem",
            gridTemplateColumns: "1fr 1fr",
          }}
        >
          <label>
            <span className={styles.label}>Título</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={FORUM_LIMITS.titleMax}
              placeholder="Ex.: Como configurar Wi-Fi no router?"
              className={styles.input}
              required
            />
            {suggestionData.q === title.trim() &&
            title.trim().length >= 2 &&
            suggestionData.items.length > 0 ? (
              <div
                className={styles.suggestBox}
                role="listbox"
                aria-label="Tópicos semelhantes"
              >
                <span className={styles.suggestHead}>Tópicos semelhantes</span>
                {suggestionData.items.map((s) => (
                  <Link
                    key={s.id}
                    href={`/forum/t/${s.shortId ?? s.id}`}
                    className={styles.suggestItem}
                    role="option"
                  >
                    {s.title}
                  </Link>
                ))}
              </div>
            ) : null}
          </label>

          <label>
            <span className={styles.label}>Área</span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={styles.select}
              required
            >
              <option value="" disabled>
                Escolhe a área do tópico...
              </option>
              {(taxonomy?.sections ?? []).map((section) => (
                <optgroup key={section.id} label={section.title}>
                  {section.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {(() => {
              const sel = taxonomy?.sections
                .flatMap((s) => s.categories)
                .find((c) => c.id === categoryId);
              return sel?.description ? (
                <p
                  style={{
                    margin: "0.25rem 0 0",
                    fontSize: "0.75rem",
                    opacity: 0.7,
                  }}
                >
                  {sel.description}
                </p>
              ) : null;
            })()}
          </label>

          <div>
            <span className={styles.label}>Prefixo (opcional)</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              <button
                type="button"
                className={`${styles.btn} ${prefixId === null ? styles.btnPrimary : ""}`}
                onClick={() => setPrefixId(null)}
              >
                Sem prefixo
              </button>
              {(taxonomy?.prefixes ?? []).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`${styles.btn} ${prefixId === p.id ? styles.btnPrimary : ""}`}
                  onClick={() => setPrefixId(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label>
          <span className={styles.label}>Mensagem</span>
          <div className={styles.formatBar}>
            <button
              type="button"
              title="Inserir imagem"
              aria-label="Inserir imagem"
              className={styles.btn}
              onClick={() => fileInputRef.current?.click()}
            >
              Img
            </button>
            {SNIPPETS.map((s) => (
              <button
                key={s.label}
                type="button"
                title={s.title}
                className={styles.btn}
                onClick={() => applySnippet(s)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div
            style={{ position: "relative" }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <textarea
              ref={textareaRef}
              rows={10}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onPaste={handlePaste}
              maxLength={FORUM_LIMITS.bodyMax}
              placeholder="Escreve a tua mensagem aqui…"
              className={styles.textarea}
              required
              minLength={FORUM_LIMITS.bodyMin}
            />
            {dragging ? (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "grid",
                  placeItems: "center",
                  background: "rgba(99, 102, 241, 0.12)",
                  border: "2px dashed #6366f1",
                  borderRadius: "0.5rem",
                  pointerEvents: "none",
                  fontSize: "0.9rem",
                }}
              >
                Solte a imagem para anexar
              </div>
            ) : null}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            style={{ display: "none" }}
            onChange={(event) => {
              clearError();
              void insertFiles(event.target.files);
              event.target.value = "";
            }}
          />
          {uploading > 0 ? (
            <p
              role="status"
              style={{
                margin: "0.35rem 0 0",
                fontSize: "0.8rem",
                opacity: 0.8,
              }}
            >
              A enviar imagem…
            </p>
          ) : null}
          {uploadError ? (
            <p
              role="alert"
              style={{
                margin: "0.35rem 0 0",
                fontSize: "0.8rem",
                color: "#dc2626",
              }}
            >
              {uploadError}{" "}
              <button
                type="button"
                className={styles.btn}
                onClick={clearError}
                style={{ fontSize: "0.75rem" }}
              >
                Fechar
              </button>
            </p>
          ) : null}
        </label>

        <label style={{ display: "contents" }}>
          <span className={styles.label}>Tags (opcional)</span>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.35rem",
              marginBottom: "0.4rem",
            }}
          >
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`${styles.btn} ${activeTags.has(tag) ? styles.btnPrimary : ""}`}
                onClick={() => toggleTag(tag)}
              >
                #{tag}
              </button>
            ))}
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="mais tags…"
              className={styles.input}
              style={{
                maxWidth: "14rem",
                padding: "0.18rem 0.45rem",
                fontSize: "0.8rem",
              }}
            />
          </div>
          <p style={{ margin: 0, fontSize: "0.75rem", opacity: 0.7 }}>
            Separa por vírgulas. Máximo de {FORUM_LIMITS.tagsMax} tags.
          </p>
        </label>

        <div className={styles.composerActions}>
          <span className={styles.composerHint}>
            Título: mínimo {FORUM_LIMITS.titleMin} car. · Mensagem: mínimo{" "}
            {FORUM_LIMITS.bodyMin} car. · Imagens: até 2 MB, PNG/JPEG/WebP (cole
            ou arraste).
          </span>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button type="button" className={styles.btn} onClick={clearDraft}>
              Limpar
            </button>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={submitting || uploading > 0}
            >
              {submitting
                ? "A publicar…"
                : uploading > 0
                  ? "A enviar imagem…"
                  : "Publicar tópico"}
            </button>
          </div>
        </div>

        {error ? (
          <p role="alert" style={{ marginTop: "0.5rem", fontSize: "0.85rem" }}>
            {error}
          </p>
        ) : null}
        {statusMsg ? (
          <p role="status" style={{ marginTop: "0.5rem", fontSize: "0.85rem" }}>
            {statusMsg}
          </p>
        ) : null}
      </form>

      <p style={{ marginTop: "1rem", fontSize: "0.85rem", opacity: 0.7 }}>
        O tópico será publicado na categoria escolhida e aparecerá no índice do
        fórum. Qualquer pessoa poderá lê-lo e responder. Usa Markdown:
        **negrito**, *itálico*, `código`, {" > "} citação e [ligação](url).
        Podes também colar ou arrastar imagens diretamente na mensagem (até 2 MB
        cada).
      </p>
    </section>
  );
}
