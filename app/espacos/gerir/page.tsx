"use client";

/**
 * BitRaiz — gerir todos os espaços (apenas admin).
 *
 * Lista todos os espaços da plataforma com ações de editar e apagar.
 * Chama GET /api/espacos, PATCH /api/espacos/[slug], DELETE /api/espacos/[slug].
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import AreaHeader from "@/components/layout/AreaHeader";

type SpaceRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  role: string;
};

export default function Page() {
  const [spaces, setSpaces] = useState<SpaceRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");

  useEffect(() => {
    loadSpaces();
  }, []);

  async function loadSpaces() {
    try {
      const response = await fetch("/api/espacos", {
        headers: { "content-type": "application/json" },
      });
      if (!response.ok) {
        setError("Não consegui carregar os espaços.");
        return;
      }
      const payload = await response.json();
      setSpaces((payload as { spaces?: SpaceRow[] }).spaces ?? []);
    } catch {
      setError("Não consegui carregar os espaços. Verifica a ligação.");
    }
  }

  async function handleSave(slug: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/espacos/${slug}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: editName || undefined,
          description: editDesc || undefined,
        }),
      });
      if (!response.ok) {
        setError("Não consegui guardar as alterações.");
        return;
      }
      setEditing(null);
      setEditName("");
      setEditDesc("");
      setMessage("Espaço atualizado.");
      await loadSpaces();
    } catch {
      setError("Não consegui guardar. Verifica a ligação.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(slug: string) {
    if (
      !confirm(
        "Tem a certeza que quer apagar este espaço? Isso apaga todos os materiais, membros e convites.",
      )
    )
      return;
    setDeleting(slug);
    setError(null);
    try {
      const response = await fetch(`/api/espacos/${slug}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError("Não consegui apagar o espaço.");
        setDeleting(null);
        return;
      }
      setMessage("Espaço apagado.");
      await loadSpaces();
    } catch {
      setError("Não consegui apagar. Verifica a ligação.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="page">
      <AreaHeader
        area="spaces"
        title="Gerir espaços"
        description="Lista todos os espaços da plataforma. Apenas administradores veem esta página."
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Espaços", href: "/espacos" },
          { label: "Gerir", href: "/espacos/gerir" },
        ]}
      />

      {error ? (
        <p role="status" className="note" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="note">
          {message}
        </p>
      ) : null}

      <ul className="list">
        {spaces.map((space) => (
          <li key={space.id}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "0.5rem",
              }}
            >
              <Link href={`/espacos/${space.slug}`}>
                <strong>{space.name}</strong>
              </Link>
              <span
                style={{
                  padding: "0.1rem 0.45rem",
                  borderRadius: "0.35rem",
                  background:
                    "color-mix(in srgb, var(--spaces) 14%, transparent)",
                  color: "var(--spaces)",
                  fontSize: "0.7rem",
                  fontWeight: "750",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                {space.role === "gestor" ? "Gestor" : "Membro"}
              </span>
              {space.role === "admin" && (
                <span
                  style={{
                    padding: "0.1rem 0.45rem",
                    borderRadius: "0.35rem",
                    background:
                      "color-mix(in srgb, var(--danger) 14%, transparent)",
                    color: "var(--danger)",
                    fontSize: "0.7rem",
                    fontWeight: "750",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  Admin
                </span>
              )}
            </div>
            {space.description ? (
              <p
                style={{ color: "var(--muted)", fontSize: "0.9rem", margin: 0 }}
              >
                {space.description}
              </p>
            ) : null}
            <div
              style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}
            >
              {editing === space.id ? (
                <>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Nome"
                    style={{
                      padding: "0.3rem 0.5rem",
                      border: "1px solid var(--border)",
                      borderRadius: "0.35rem",
                      background: "var(--surface-low)",
                      color: "var(--text)",
                      fontSize: "0.9rem",
                    }}
                  />
                  <textarea
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    placeholder="Descrição"
                    style={{
                      padding: "0.3rem 0.5rem",
                      border: "1px solid var(--border)",
                      borderRadius: "0.35rem",
                      background: "var(--surface-low)",
                      color: "var(--text)",
                      fontSize: "0.9rem",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => handleSave(space.slug)}
                    disabled={busy}
                    className="actionPrimary"
                  >
                    Guardar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="actionSecondary"
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(space.id);
                      setEditName(space.name);
                      setEditDesc(space.description);
                    }}
                    className="actionSecondary"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(space.slug)}
                    disabled={deleting === space.id || busy}
                    className="actionSecondary danger"
                  >
                    {deleting === space.id ? "A apagar…" : "Apagar"}
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {spaces.length === 0 && !busy && !error && !message && (
        <p className="note">Não há espaços na plataforma.</p>
      )}
    </div>
  );
}
