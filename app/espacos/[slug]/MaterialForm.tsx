"use client";

/**
 * BitRaiz — publicar ou editar um material num espaço.
 *
 * Dois modos, um componente: com `material` → edita (PATCH); sem → cria
 * (POST). O `slug` é gerado do título no servidor; o form só envia título,
 * texto e `published`.
 *
 * Inclui pré-visualização Markdown em tempo real e atalho Ctrl+Enter para
 * guardar rapidamente.
 *
 * Só aparece a gestores, mas isso é a interface a ser simpática: a autorização
 * a sério está no armazenamento, que devolve `null` a quem não é gestor. Um
 * formulário escondido não é uma permissão negada.
 */

import { useRef, useState } from "react";
import MarkdownContent from "@/components/wiki/MarkdownContent";
import type { SpaceMaterial } from "@/lib/spaces/types";
import styles from "../Espacos.module.css";

type Props = {
  spaceId: string;
  /** Se presente → modo edição; se ausente → modo criação. */
  material?: SpaceMaterial;
  /** Chamado depois de um save bem-sucedido (post ou patch). */
  onDone?: () => void;
  /** Chamado pelo botão Cancelar (só em modo edição). */
  onCancel?: () => void;
};

export default function MaterialForm({
  spaceId,
  material,
  onDone,
  onCancel,
}: Props) {
  const isEdit = Boolean(material);
  const formRef = useRef<HTMLFormElement>(null);

  const [bodyDraft, setBodyDraft] = useState(material?.body ?? "");
  const [previewMode, setPreviewMode] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    const formEl = event.currentTarget;
    const form = new FormData(formEl);

    const payload = {
      spaceId,
      title: String(form.get("title") ?? "").trim(),
      body: bodyDraft.trim(),
      published: form.get("published") === "on",
    };

    const url = isEdit
      ? `/api/espacos/materiais/${material!.id}`
      : "/api/espacos/materiais";
    const method = isEdit ? "PATCH" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let detail = "";
        try {
          const errorPayload = await response.json();
          if (errorPayload?.error) detail = ` (${errorPayload.error})`;
        } catch {
          // corpo não é JSON — a mensagem genérica fica.
        }
        setMessage(
          `Não consegui guardar.${detail} Verifica os campos e tenta outra vez.`,
        );
        return;
      }

      setMessage(isEdit ? "Guardado." : "Publicado.");
      if (!isEdit) {
        formEl.reset();
        setBodyDraft("");
        setPreviewMode(false);
      }
      onDone?.();
    } catch {
      setMessage("Não consegui guardar. Verifica a ligação.");
    } finally {
      setBusy(false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !busy) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  return (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit}>
      <h2>{isEdit ? `Editar: ${material!.title}` : "Publicar um material"}</h2>

      <label htmlFor="material-title">Título</label>
      <input
        id="material-title"
        name="title"
        required
        defaultValue={material?.title ?? ""}
      />

      <div className={styles.editorHeader}>
        <label htmlFor="material-body">Texto (Markdown)</label>
        <div
          className={styles.editorTabs}
          role="group"
          aria-label="Modo do editor"
        >
          <button
            type="button"
            aria-pressed={!previewMode}
            onClick={() => setPreviewMode(false)}
          >
            Escrever
          </button>
          <button
            type="button"
            aria-pressed={previewMode}
            onClick={() => setPreviewMode(true)}
            disabled={bodyDraft.trim().length === 0}
          >
            Pré-visualizar
          </button>
        </div>
      </div>

      {previewMode ? (
        <div className={styles.previewBox}>
          <MarkdownContent source={bodyDraft} />
        </div>
      ) : (
        <textarea
          id="material-body"
          name="body"
          required
          value={bodyDraft}
          onChange={(event) => setBodyDraft(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      )}

      <label className={styles.checkboxLabel}>
        <input
          type="checkbox"
          name="published"
          defaultChecked={material?.published ?? true}
        />{" "}
        Publicar já (desmarca para guardar como rascunho)
      </label>

      <div className={styles.formActions}>
        <button type="submit" className="actionPrimary" disabled={busy}>
          {busy ? "A guardar…" : isEdit ? "Guardar alterações" : "Publicar"}
        </button>
        {isEdit && onCancel ? (
          <button type="button" className="actionSecondary" onClick={onCancel}>
            Cancelar
          </button>
        ) : null}
      </div>

      {message ? (
        <p role="status" className="note">
          {message}
        </p>
      ) : null}
    </form>
  );
}
