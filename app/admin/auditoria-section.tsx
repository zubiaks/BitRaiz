"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import styles from "@/components/forum/Forum.module.css";

type AuditEntry = {
  id: string;
  action: string;
  actorUserId: string;
  actorRole: string | null;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  requestId: string | null;
  ipHash: string | null;
  createdAt: string;
};

type AuditoriaSectionProps = {
  initialThreadSlug?: string;
};

export function AuditoriaSection({ initialThreadSlug }: AuditoriaSectionProps) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [count, setCount] = useState(0);
  const [filters, setFilters] = useState({
    action: "",
    actorUserId: "",
    threadSlug: initialThreadSlug ?? "",
    from: "",
    to: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      if (filters.action) sp.set("action", filters.action);
      if (filters.actorUserId) sp.set("actorUserId", filters.actorUserId);
      if (filters.threadSlug) sp.set("threadSlug", filters.threadSlug);
      if (filters.from) sp.set("from", filters.from);
      if (filters.to) sp.set("to", filters.to);
      sp.set("limit", "50");
      sp.set("offset", String(offset));

      const res = await fetch(`/api/admin/auditoria?${sp.toString()}`);
      if (!res.ok) {
        setError(`Erro ${res.status} ao carregar auditoria.`);
        setBusy(false);
        return;
      }
      const body = await res.json();
      setEntries(body.entries ?? []);
      setCount(body.count ?? 0);
    } catch {
      setError("Erro de rede ao carregar auditoria.");
    } finally {
      setBusy(false);
    }
  }, [
    filters.action,
    filters.actorUserId,
    filters.threadSlug,
    filters.from,
    filters.to,
    offset,
  ]);

  const exportCSV = async () => {
    setBusy(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      if (filters.action) sp.set("action", filters.action);
      if (filters.actorUserId) sp.set("actorUserId", filters.actorUserId);
      if (filters.threadSlug) sp.set("threadSlug", filters.threadSlug);
      if (filters.from) sp.set("from", filters.from);
      if (filters.to) sp.set("to", filters.to);
      sp.set("format", "csv");

      const res = await fetch(`/api/admin/auditoria?${sp.toString()}`);
      if (!res.ok) {
        setError(`Erro ${res.status} ao exportar CSV.`);
        setBusy(false);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError("Erro de rede ao exportar CSV.");
    } finally {
      setBusy(false);
    }
  };

  const exportJSONL = async () => {
    setBusy(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      if (filters.action) sp.set("action", filters.action);
      if (filters.actorUserId) sp.set("actorUserId", filters.actorUserId);
      if (filters.threadSlug) sp.set("threadSlug", filters.threadSlug);
      if (filters.from) sp.set("from", filters.from);
      if (filters.to) sp.set("to", filters.to);
      sp.set("format", "jsonl");

      const res = await fetch(`/api/admin/auditoria?${sp.toString()}`);
      if (!res.ok) {
        setError(`Erro ${res.status} ao exportar JSONL.`);
        setBusy(false);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `auditoria-${new Date().toISOString().slice(0, 10)}.jsonl`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError("Erro de rede ao exportar JSONL.");
    } finally {
      setBusy(false);
    }
  };

  const clearFilters = () => {
    setFilters({
      action: "",
      actorUserId: "",
      threadSlug: "",
      from: "",
      to: "",
    });
    setOffset(0);
  };

  return (
    <section className={styles.board} aria-label="Registo de auditoria">
      <div className={styles.boardHead}>
        <span>Evento</span>
        <span>Ator</span>
        <span>Alvo</span>
        <span>Data</span>
      </div>

      <div className={styles.row}>
        <div
          style={{ flex: 1, display: "flex", gap: "0.4rem", flexWrap: "wrap" }}
        >
          <input
            value={filters.action}
            onChange={(e) => setFilters({ ...filters, action: e.target.value })}
            placeholder="Ação (ex.: forum.thread_locked)"
            className={styles.input}
          />
          <input
            value={filters.actorUserId}
            onChange={(e) =>
              setFilters({ ...filters, actorUserId: e.target.value })
            }
            placeholder="Ator (user id)"
            className={styles.input}
          />
          <input
            value={filters.threadSlug}
            onChange={(e) =>
              setFilters({ ...filters, threadSlug: e.target.value })
            }
            placeholder="Tópico (slug)"
            className={styles.input}
          />
          <input
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            type="date"
            className={styles.input}
          />
          <input
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            type="date"
            className={styles.input}
          />
          <button onClick={load} disabled={busy} className={styles.btn}>
            {busy ? "…" : "Aplicar"}
          </button>
          <button onClick={clearFilters} className={styles.btn}>
            Limpar
          </button>
          <button
            onClick={exportCSV}
            disabled={busy}
            className={styles.btnSmall}
          >
            CSV
          </button>
          <button
            onClick={exportJSONL}
            disabled={busy}
            className={styles.btnSmall}
          >
            JSONL
          </button>
        </div>
        <div className={styles.countCell}>
          <strong>{count}</strong>
          <span>eventos</span>
        </div>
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

      {entries.length === 0 ? (
        <div className={styles.row}>
          <p className={styles.threadExcerpt}>
            Sem eventos de auditoria neste filtro.
          </p>
        </div>
      ) : (
        entries.map((entry) => (
          <div key={entry.id} className={styles.row}>
            <div>
              <h2 className={styles.threadTitle}>{entry.action}</h2>
              <p className={styles.threadExcerpt}>
                {Object.keys(entry.metadata).length > 0
                  ? JSON.stringify(entry.metadata).slice(0, 200)
                  : "Sem metadados"}
                {entry.requestId ? ` · req ${entry.requestId}` : ""}
              </p>
            </div>

            <div className={styles.countCell}>
              <strong>{entry.actorRole ?? "sistema"}</strong>
              <span>{entry.actorUserId}</span>
            </div>

            <div className={styles.countCell}>
              <strong>{entry.targetType}</strong>
              {(() => {
                const threadSlug = String(entry.metadata?.threadSlug ?? "");
                const replyId = String(entry.metadata?.replyId ?? "");
                if (!threadSlug) {
                  return <span>{entry.targetId}</span>;
                }
                return (
                  <Link
                    href={
                      replyId
                        ? `/forum/${threadSlug}#reply-${replyId}`
                        : `/forum/${threadSlug}`
                    }
                    style={{ textDecoration: "underline", cursor: "pointer" }}
                  >
                    {entry.targetId}
                  </Link>
                );
              })()}
            </div>

            <div className={styles.activityCell}>
              <strong>{entry.createdAt.slice(0, 10)}</strong>
              <span>{new Date(entry.createdAt).toLocaleTimeString()}</span>
            </div>
          </div>
        ))
      )}
    </section>
  );
}
