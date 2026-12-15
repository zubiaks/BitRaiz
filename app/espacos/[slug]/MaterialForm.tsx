"use client";

/**
 * BitRaiz — publicar ou editar um material num espaço.
 *
 * Dois modos, um componente: com `material` → edita (PATCH); sem → cria
 * (POST). O `slug` é gerado do título no servidor; o form só envia título,
 * texto e `published`.
 *
 * Só aparece a gestores, mas isso é a interface a ser simpática: a autorização
 * a sério está no armazenamento, que devolve `null` a quem não é gestor. Um
 * formulário escondido não é uma permissão negada.
 */

import { useState } from "react";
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
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    // ··· `event.currentTarget` só existe durante a execução síncrona do
    // handler. Depois do `await fetch`, é `null` — e `formEl.reset()` apanhava
    // um TypeError que caía no `catch` e mostrava "não consegui guardar"
    // mesmo quando o POST tinha corrido bem. A referência é capturada aqui.
    const formEl = event.currentTarget;
    const form = new FormData(formEl);

    const payload = {
      spaceId,
      title: String(form.get("title") ?? "").trim(),
      body: String(form.get("body") ?? "").trim(),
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
        // ··· A rota devolve `400` com `{error: "titulo-invalido"}` etc. Sem
        // ler o corpo, o utilizador vê sempre a mesma mensagem genérica e
        // nunca sabe o que falhou. Esta leitura dá-lhe a razão real.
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
      if (!isEdit) formEl.reset();
      onDone?.();
    } catch {
      setMessage("Não consegui guardar. Verifica a ligação.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <h2>{isEdit ? `Editar: ${material!.title}` : "Publicar um material"}</h2>

      <label htmlFor="material-title">Título</label>
      <input
        id="material-title"
        name="title"
        required
        defaultValue={material?.title ?? ""}
      />

      <label htmlFor="material-body">Texto (Markdown)</label>
      <textarea
        id="material-body"
        name="body"
        required
        defaultValue={material?.body ?? ""}
      />

      <label>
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
