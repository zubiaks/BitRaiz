"use client";

/**
 * BitRaiz — criar um espaço (apenas admin).
 *
 * Formulário do lado do cliente que chama POST /api/espacos.
 * A autorização (apenas admin) é verificada no servidor pelo armazenamento.
 */

import { useState } from "react";
import Link from "next/link";
import AreaHeader from "@/components/layout/AreaHeader";

export default function Page() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);

    const form = new FormData(event.currentTarget);
    const slug = String(form.get("slug") ?? "").trim();
    const name = String(form.get("name") ?? "").trim();
    const description =
      String(form.get("description") ?? "").trim() || undefined;

    try {
      const response = await fetch("/api/espacos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, name, description }),
      });

      if (!response.ok) {
        let detail = "";
        try {
          const payload = await response.json();
          if (payload?.error) detail = ` (${payload.error})`;
        } catch {
          // corpo não é JSON
        }
        setError(`Não consegui criar o espaço.${detail}`);
        return;
      }

      setMessage("Espaço criado.");
      event.currentTarget.reset();
    } catch {
      setError("Não consegui criar o espaço. Verifica a ligação.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <AreaHeader
        area="spaces"
        title="Criar espaço"
        description="Um espaço é um grupo fechado — uma turma, um curso, um clube. Não aparece em motores de busca."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Espaços", href: "/espacos" },
          { label: "Criar espaço", href: "/espacos/novo" },
        ]}
      />

      <form onSubmit={handleSubmit} className="form">
        <label htmlFor="slug">
          <span className="label">Slug do espaço</span>
          <input
            id="slug"
            name="slug"
            required
            maxLength={80}
            placeholder="ex.: turma-2026"
            disabled={busy}
          />
        </label>

        <label htmlFor="name">
          <span className="label">Nome</span>
          <input
            id="name"
            name="name"
            required
            maxLength={160}
            placeholder="ex.: Turma de 2026"
            disabled={busy}
          />
        </label>

        <label htmlFor="description">
          <span className="label">Descrição (opcional)</span>
          <textarea
            id="description"
            name="description"
            maxLength={500}
            placeholder="O que é este espaço?"
            disabled={busy}
          />
        </label>

        <div className="formActions">
          <button type="submit" disabled={busy} className="actionPrimary">
            {busy ? "A criar…" : "Criar espaço"}
          </button>
          <Link href="/espacos" className="actionSecondary">
            Cancelar
          </Link>
        </div>

        {message ? (
          <p role="status" className="note">
            {message}
          </p>
        ) : null}
        {error ? (
          <p role="status" className="note" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        ) : null}
      </form>
    </div>
  );
}
