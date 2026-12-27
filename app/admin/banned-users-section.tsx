"use client";

import { useState } from "react";
import styles from "@/components/forum/Forum.module.css";

type BannedUser = {
  id: string;
  handle: string;
  display_name: string;
  email: string;
  banned_at: string | null;
  banned_reason: string | null;
  banned_by: string | null;
};

type BannedUsersSectionProps = {
  initialUsers: BannedUser[];
};

export function BannedUsersSection({ initialUsers }: BannedUsersSectionProps) {
  const [users, setUsers] = useState<BannedUser[]>(initialUsers);
  const [banReason, setBanReason] = useState("");
  const [banTargetId, setBanTargetId] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isBusy = (id: string) => busy === id;

  async function banUser() {
    if (!banTargetId || !banReason.trim()) {
      setError("Informe o utilizador e o motivo.");
      return;
    }
    setBusy(banTargetId);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: banTargetId, reason: banReason.trim() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Erro ${res.status}`);
        setBusy(null);
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== banTargetId));
      setBanTargetId("");
      setBanReason("");
    } catch {
      setError("Erro de rede ao banir utilizador.");
    } finally {
      setBusy(null);
    }
  }

  async function unbanUser(userId: string) {
    setBusy(userId);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Erro ${res.status}`);
        setBusy(null);
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch {
      setError("Erro de rede ao desbanir utilizador.");
    } finally {
      setBusy(null);
    }
  }

  const formatDate = (iso: string | null): string => {
    if (!iso) return "—";
    return new Date(iso).toLocaleString("pt-PT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <section className={styles.board} aria-label="Utilizadores banidos">
      <div className={styles.boardHead}>
        <span>Utilizador</span>
        <span>Motivo</span>
        <span>Banido em</span>
        <span>Ações</span>
      </div>

      {error && (
        <div className={styles.row}>
          <p
            className={styles.threadExcerpt}
            style={{ color: "var(--destructive)" }}
          >
            {error}
          </p>
        </div>
      )}

      <div className={styles.row}>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="ID do utilizador"
            value={banTargetId}
            onChange={(e) => setBanTargetId(e.target.value)}
            className={styles.input}
          />
          <input
            type="text"
            placeholder="Motivo do banimento"
            value={banReason}
            onChange={(e) => setBanReason(e.target.value)}
            className={styles.input}
          />
          <button
            type="button"
            disabled={busy !== null}
            onClick={banUser}
            className={styles.btn}
          >
            Banir
          </button>
        </div>
      </div>

      {users.length === 0 ? (
        <div className={styles.row}>
          <p className={styles.threadExcerpt}>Nenhum utilizador banido.</p>
        </div>
      ) : (
        users.map((u) => (
          <div key={u.id} className={styles.row}>
            <div>
              <p className={styles.threadExcerpt}>
                <strong>{u.display_name}</strong> ({u.handle})
              </p>
              <p
                className={styles.threadExcerpt}
                style={{ fontSize: "0.85rem", opacity: 0.7 }}
              >
                {u.email} · banido por {u.banned_by ?? "desconhecido"}
              </p>
              {u.banned_reason && (
                <p
                  className={styles.threadExcerpt}
                  style={{
                    fontSize: "0.8rem",
                    opacity: 0.6,
                    marginTop: "0.25rem",
                  }}
                >
                  {u.banned_reason}
                </p>
              )}
            </div>
            <div className={styles.countCell}>
              <span>{formatDate(u.banned_at)}</span>
            </div>
            <div className={styles.activityCell}>
              <button
                type="button"
                disabled={isBusy(u.id)}
                onClick={() => unbanUser(u.id)}
                className={styles.btn}
              >
                {isBusy(u.id) ? "…" : "Desbanir"}
              </button>
            </div>
          </div>
        ))
      )}
    </section>
  );
}
