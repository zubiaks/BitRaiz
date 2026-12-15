"use client";

/**
 * BitRaiz — publicar um material num espaço.
 *
 * Só aparece a gestores, mas isso é a interface a ser simpática: a autorização
 * a sério está no armazenamento, que devolve `null` a quem não é gestor. Um
 * formulário escondido não é uma permissão negada.
 */

import { useState } from "react";
import styles from "../Espacos.module.css";

export default function MaterialForm({ spaceId }: { spaceId: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    // ··· `event.currentTarget` só existe durante a execução síncrona do
    // handler. Depois do `await fetch`, é `null` — e `formEl.reset()` apanhava
    // um TypeError que caía no `catch` e mostrava "não consegui publicar"
    // mesmo quando o POST tinha corrido bem. A referência é capturada aqui.
    const formEl = event.currentTarget;
    const form = new FormData(formEl);

    try {
      const response = await fetch("/api/espacos/materiais", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          spaceId,
          title: String(form.get("title") ?? "").trim(),
          body: String(form.get("body") ?? "").trim(),
          published: form.get("published") === "on",
        }),
      });

      if (!response.ok) {
        // ··· A rota devolve `400` com `{error: "slug-invalido"}` etc. Sem ler
        // o corpo, o utilizador vê sempre a mesma mensagem genérica e nunca
        // sabe o que falhou. Esta leitura dá-lhe a razão real.
        let detail = "";
        try {
          const payload = await response.json();
          if (payload?.error) detail = ` (${payload.error})`;
        } catch {
          // corpo não é JSON — a mensagem genérica fica.
        }
        setMessage(
          `Não consegui publicar.${detail} Verifica os campos e tenta outra vez.`,
        );
        return;
      }

      setMessage("Publicado. Recarrega para o veres na lista.");
      formEl.reset();
    } catch {
      setMessage("Não consegui publicar. Verifica a ligação.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <h2>Publicar um material</h2>

      <label htmlFor="material-title">Título</label>
      <input id="material-title" name="title" required />

      <label htmlFor="material-body">Texto (Markdown)</label>
      <textarea id="material-body" name="body" required />

      <label>
        <input type="checkbox" name="published" defaultChecked /> Publicar já
        (desmarca para guardar como rascunho)
      </label>

      <button type="submit" className="actionPrimary" disabled={busy}>
        {busy ? "A publicar…" : "Publicar"}
      </button>

      {message ? (
        <p role="status" className="note">
          {message}
        </p>
      ) : null}
    </form>
  );
}
