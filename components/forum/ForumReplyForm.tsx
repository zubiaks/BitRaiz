"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FORUM_LIMITS } from "@/lib/forum/types";
import { buildImageMarkdown, insertAtCursor } from "@/lib/forum/editor";
import { useForumImageUpload } from "./useForumImageUpload";
import styles from "./Forum.module.css";

export default function ForumReplyForm({ slug }: { slug: string }) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [uploadedImageKeys, setUploadedImageKeys] = useState<string[]>([]);
  const {
    uploadFile,
    uploading,
    error: uploadError,
    clearError,
  } = useForumImageUpload();

  useEffect(() => {
    function handleQuote(event: Event) {
      const detail = (event as CustomEvent<{ text?: string }>).detail;
      const text = detail?.text ?? "";
      if (!text) return;
      const el = textareaRef.current;
      const start = el?.selectionStart ?? body.length;
      const end = el?.selectionEnd ?? body.length;
      const insertion = insertAtCursor(body, start, end, text);
      setBody(insertion.value);
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(
          insertion.selectionStart,
          insertion.selectionStart,
        );
      });
    }
    window.addEventListener("forum:quote", handleQuote);
    return () => window.removeEventListener("forum:quote", handleQuote);
  }, [body]);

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

    for (const file of list) {
      const result = await uploadFile(file);
      if (!result) continue;
      const markdown = buildImageMarkdown(result.url, "imagem");
      const insertion = insertAtCursor(current, start, end, markdown);
      current = insertion.value;
      start = insertion.selectionStart;
      end = insertion.selectionStart;
      setUploadedImageKeys((prev) => [...prev, result.key]);
    }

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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setStatusMsg(null);

    const cleanBody = body.trim();
    if (cleanBody.length < FORUM_LIMITS.bodyMin) {
      setError(`Escreve pelo menos ${FORUM_LIMITS.bodyMin} caracteres.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/forum/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: cleanBody, mediaKeys: uploadedImageKeys }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? `Erro a responder (${res.status}).`);
        return;
      }

      setBody("");
      setUploadedImageKeys([]);
      setStatusMsg("Resposta publicada.");
      clearError();
      router.refresh();
    } catch {
      setError("Falha de rede a responder.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={styles.composerBox} aria-label="Responder ao tópico">
      <form onSubmit={handleSubmit} className={styles.composerActions}>
        <div
          style={{ position: "relative", width: "100%" }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <textarea
            ref={textareaRef}
            id="forum-reply-editor"
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onPaste={handlePaste}
            rows={6}
            maxLength={FORUM_LIMITS.bodyMax}
            placeholder="Escreve a tua resposta aqui…"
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

        <div
          className={styles.formatBar}
          style={{ marginTop: "0.4rem", marginBottom: "0.35rem" }}
        >
          <button
            type="button"
            title="Inserir imagem"
            aria-label="Inserir imagem"
            className={styles.btn}
            onClick={() => fileInputRef.current?.click()}
          >
            Img
          </button>
          <span
            style={{ fontSize: "0.75rem", opacity: 0.7, alignSelf: "center" }}
          >
            Cole ou arraste imagens (até 2 MB)
          </span>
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

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            flexWrap: "wrap",
          }}
        >
          <span style={{ fontSize: "0.75rem", opacity: 0.7 }}>
            Markdown suportado · Imagens: até 2 MB, PNG/JPEG/WebP.
          </span>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={submitting || uploading > 0}
            >
              {submitting
                ? "A publicar…"
                : uploading > 0
                  ? "A enviar imagem…"
                  : "Responder"}
            </button>
          </div>
        </div>

        {uploading > 0 ? (
          <p
            role="status"
            style={{ margin: "0.35rem 0 0", fontSize: "0.8rem", opacity: 0.8 }}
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
        {error ? (
          <p role="alert" style={{ margin: "0.5rem 0 0", fontSize: "0.85rem" }}>
            {error}
          </p>
        ) : null}
        {statusMsg ? (
          <p
            role="status"
            style={{ margin: "0.5rem 0 0", fontSize: "0.85rem" }}
          >
            {statusMsg}
          </p>
        ) : null}
      </form>
    </section>
  );
}
