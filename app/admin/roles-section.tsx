"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/components/forum/Forum.module.css";

type UserRow = {
  id: string;
  handle: string;
  nick: string | null;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  role: string;
  createdAt: string;
};

type Props = {
  initialUsers: UserRow[];
  roles: string[];
};

export function RolesSection({ initialUsers, roles }: Props) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function changeRole(userId: string, newRole: string) {
    setSaving(userId);
    setError(null);
    try {
      const res = await fetch("/api/admin/roles", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId, role: newRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Erro ao alterar papel.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)),
      );
      router.refresh();
    } catch {
      setError("Erro de rede.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <section className={styles.board} aria-label="Gestão de cargos">
      <h2 className={styles.title} style={{ fontSize: "1.2rem" }}>
        Cargos &amp; Staff
      </h2>
      <p className={styles.threadExcerpt}>
        Atribui papéis RBAC aos utilizadores. Apenas admins podem alterar.
      </p>
      {error && (
        <p style={{ color: "var(--destructive)", margin: "0.5rem 0" }}>
          {error}
        </p>
      )}
      <div className={styles.boardHead}>
        <span>Utilizador</span>
        <span>Papel atual</span>
        <span>Alterar para</span>
      </div>
      {users.map((u) => (
        <div key={u.id} className={styles.row}>
          <div>
            <strong>{u.nick ?? u.handle}</strong>
            <br />
            <span style={{ fontSize: "0.85rem", opacity: 0.7 }}>
              {u.email ?? u.handle}
            </span>
          </div>
          <div className={styles.countCell}>
            <strong>{u.role}</strong>
          </div>
          <div className={styles.activityCell}>
            <select
              value={u.role}
              disabled={saving === u.id}
              onChange={(e) => changeRole(u.id, e.target.value)}
              style={{ padding: "0.3rem", borderRadius: "var(--radius)" }}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
      ))}
      {users.length === 0 && (
        <div className={styles.row}>
          <p className={styles.threadExcerpt}>Sem utilizadores.</p>
        </div>
      )}
    </section>
  );
}
