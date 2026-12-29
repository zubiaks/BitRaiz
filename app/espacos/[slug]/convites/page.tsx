"use client";

/**
 * BitRaiz — gerir convites de um espaço (apenas admin ou gestor).
 *
 * Lista convites, cria novos e revoga existentes.
 * Chama GET/POST /api/espacos/[slug]/convites e DELETE /api/espacos/[slug]/convites/[code].
 */

import { useEffect, useState } from "react";
import AreaHeader from "@/components/layout/AreaHeader";

type InviteRow = {
  code: string;
  role: string;
  maxUses: number;
  uses: number;
  expiresAt: string | null;
  createdAt: string;
  createdBy: string | null;
};

export default function Page({ params }: { params: { slug: string } }) {
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<"membro" | "gestor">("membro");
  const [maxUses, setMaxUses] = useState<number | "">("");
  const [expiresAt, setExpiresAt] = useState<string>("");

  const loadInvites = async () => {
    try {
      const response = await fetch(`/api/espacos/${params.slug}/convites`, {
        headers: { "content-type": "application/json" },
      });
      if (!response.ok) {
        if (response.status === 404) {
          setError("Espaço não encontrado.");
        } else if (response.status === 403) {
          setError("Sem permissão para ver convites deste espaço.");
        } else {
          setError("Não consegui carregar os convites.");
        }
        return;
      }
      const payload = await response.json();
      setInvites((payload as { invites?: InviteRow[] }).invites ?? []);
    } catch {
      setError("Não consegui carregar os convites. Verifica a ligação.");
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadInvites();
  }, [params.slug]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const body: {
      role?: "membro" | "gestor";
      maxUses?: number;
      expiresAt?: string | null;
    } = { role };
    if (maxUses !== "" && maxUses !== 0) body.maxUses = Number(maxUses);
    body.expiresAt = expiresAt || null;

    try {
      const response = await fetch(`/api/espacos/${params.slug}/convites`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        let detail = "";
        try {
          const payload = await response.json();
          if (payload?.error) detail = ` (${payload.error})`;
        } catch {
          // corpo não é JSON
        }
        setError(`Não consegui criar o convite.${detail}`);
        return;
      }

      setMessage("Convite criado.");
      setRole("membro");
      setMaxUses("");
      setExpiresAt("");
      await loadInvites();
    } catch {
      setError("Não consegui criar o convite. Verifica a ligação.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(code: string) {
    setRevoking(code);
    setError(null);
    try {
      const response = await fetch(
        `/api/espacos/${params.slug}/convites/${code}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setError("Não consegui revogar o convite.");
        setRevoking(null);
        return;
      }
      setMessage("Convite revogado.");
      await loadInvites();
    } catch {
      setError("Não consegui revogar. Verifica a ligação.");
    } finally {
      setRevoking(null);
    }
  }

  return (
    <div className="page">
      <AreaHeader
        area="spaces"
        title="Convites"
        description={`Convites para o espaço "${params.slug}". Apenas gestores e administradores podem gerir convites.`}
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Espaços", href: "/espacos" },
          { label: params.slug, href: `/espacos/${params.slug}` },
          { label: "Convites", href: `/espacos/${params.slug}/convites` },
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

      <form onSubmit={handleCreate} className="form">
        <h2>Criar convite</h2>
        <label htmlFor="invite-role">
          <span className="label">Papel no espaço</span>
          <select
            id="invite-role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as "membro" | "gestor")}
            disabled={busy}
          >
            <option value="membro">Membro</option>
            <option value="gestor">Gestor</option>
          </select>
        </label>
        <label htmlFor="invite-max-uses">
          <span className="label">Utilizações máximas (opcional)</span>
          <input
            id="invite-max-uses"
            name="maxUses"
            type="number"
            min="1"
            value={typeof maxUses === "number" ? String(maxUses) : ""}
            onChange={(e) => {
              const v = e.target.value;
              setMaxUses(v === "" ? "" : Number(v));
            }}
            placeholder="1"
            disabled={busy}
          />
        </label>
        <label htmlFor="invite-expires">
          <span className="label">Expira em (opcional)</span>
          <input
            id="invite-expires"
            name="expiresAt"
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            disabled={busy}
          />
        </label>
        <div className="formActions">
          <button type="submit" disabled={busy} className="actionPrimary">
            {busy ? "A criar…" : "Criar convite"}
          </button>
        </div>
      </form>

      <h2>Convites existentes</h2>
      <ul className="list">
        {invites.map((invite) => (
          <li key={invite.code}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "0.5rem",
              }}
            >
              <code style={{ fontSize: "0.85rem", color: "var(--text)" }}>
                {invite.code}
              </code>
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
                {invite.role === "gestor" ? "Gestor" : "Membro"}
              </span>
              {invite.maxUses > 0 && (
                <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                  {invite.uses}/{invite.maxUses} usado(s)
                </span>
              )}
              {invite.expiresAt && (
                <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                  expira {new Date(invite.expiresAt).toLocaleString("pt-PT")}
                </span>
              )}
              <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                criado {new Date(invite.createdAt).toLocaleString("pt-PT")}
              </span>
              {invite.createdBy && (
                <span style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                  {invite.createdBy}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => handleRevoke(invite.code)}
              disabled={revoking === invite.code || busy}
              className="actionSecondary danger"
            >
              {revoking === invite.code ? "A revogar…" : "Revogar"}
            </button>
          </li>
        ))}
      </ul>

      {invites.length === 0 && !busy && !error && !message && (
        <p className="note">Não há convites para este espaço.</p>
      )}
    </div>
  );
}
