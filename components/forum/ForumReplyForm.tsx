"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FORUM_LIMITS } from "@/lib/forum/types";
import RichMarkdownEditor from "./RichMarkdownEditor";
import { useForumImageUpload } from "./useForumImageUpload";
import styles from "./Forum.module.css";

export default function ForumReplyForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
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
    function onQuote(event: CustomEvent<{ text: string }>) {
      setBody((prev) => (prev ? `${prev}\n\n${event.detail.text}` : event.detail.text));
    }
    window.addEventListener("forum:quote", onQuote as EventListener);
    return () => window.removeEventListener("forum:quote", onQuote as EventListener);
  }, []);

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
        <div>
          <RichMarkdownEditor
            id="forum-reply-editor"
            value={body}
            onChange={setBody}
            rows={6}
            maxLength={FORUM_LIMITS.bodyMax}
            minLength={FORUM_LIMITS.bodyMin}
            required
            placeholder="Escreve a tua resposta aqui…"
            uploadFile={uploadFile}
            uploading={uploading}
            uploadError={uploadError}
            onUploaded={(key) =>
              setUploadedImageKeys((prev) =>
                prev.includes(key) ? prev : [...prev, key],
              )
            }
            onUploadError={setError}
            onClearUploadError={clearError}
          />
        </div>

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
