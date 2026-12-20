"use client";

import { useState } from "react";
import Link from "next/link";
import { USER_ROLE_LABELS } from "@/lib/auth/permissions";
import styles from "@/components/forum/Forum.module.css";

type ForumReport = {
  id: string;
  threadSlug: string | null;
  replyId: string | null;
  reporterUserId: string | null;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
};

type ModerationSectionProps = {
  initialReports: ForumReport[];
};

export function ModerationSection({ initialReports }: ModerationSectionProps) {
  const [reports, setReports] = useState<ForumReport[]>(initialReports);
  const [statusFilter, setStatusFilter] = useState<
    "open" | "resolved" | "dismissed" | "all"
  >("open");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const counts = initialReports.reduce(
    (acc, r) => {
      acc[r.status] += 1;
      return acc;
    },
    { open: 0, resolved: 0, dismissed: 0 },
  );

  const filtered =
    statusFilter === "all"
      ? reports
      : reports.filter((r) => r.status === statusFilter);

  const setReportStatus = async (
    reportId: string,
    status: "resolved" | "dismissed",
  ) => {
    setBusy(reportId);
    setError(null);
    try {
      const res = await fetch("/api/admin/moderacao", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, resolution: status }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Erro ${res.status}`);
        setBusy(null);
        return;
      }
      const body = await res.json();
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, ...body.report } : r)),
      );
    } catch {
      setError("Erro de rede ao atualizar denúncia.");
    } finally {
      setBusy(null);
    }
  };

  const isBusy = (id: string) => busy === id;

  return (
    <section
      className={styles.board}
      aria-label="Moderação de denúncias do fórum"
    >
      <div className={styles.boardHead}>
        <span>Denúncias</span>
        <span>Estado</span>
        <span>Alvo</span>
        <span>Ações</span>
      </div>

      <div className={styles.row}>
        <div>
          <label className={styles.filterLabel}>Estado</label>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                (e.target.value === "all" ? "all" : e.target.value) as
                  "open" | "resolved" | "dismissed" | "all",
              )
            }
            className={styles.input}
          >
            <option value="all">Todos</option>
            <option value="open">Abertos</option>
            <option value="resolved">Resolvidos</option>
            <option value="dismissed">Descartados</option>
          </select>
        </div>
        <div className={styles.countCell}>
          <strong>{counts.open}</strong>
          <span>abertos</span>
        </div>
        <div className={styles.countCell}>
          <strong>{counts.resolved}</strong>
          <span>resolvidos</span>
        </div>
        <div className={styles.countCell}>
          <strong>{counts.dismissed}</strong>
          <span>descartados</span>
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

      {filtered.length === 0 ? (
        <div className={styles.row}>
          <p className={styles.threadExcerpt}>Sem denúncias neste filtro.</p>
        </div>
      ) : (
        filtered.map((report) => (
          <div key={report.id} className={styles.row}>
            <div>
              <p className={styles.threadExcerpt}>
                {report.reason.slice(0, 200)}
                {report.reason.length > 200 ? "…" : ""}
              </p>
              <p
                className={styles.threadExcerpt}
                style={{ fontSize: "0.85rem", opacity: 0.7 }}
              >
                {report.threadSlug
                  ? `Tópico: ${report.threadSlug}`
                  : "Sem tópico"}
                {report.replyId ? ` · Resposta: ${report.replyId}` : ""}
                {report.reporterUserId
                  ? ` · Por: ${report.reporterUserId}`
                  : ""}
              </p>
              {report.threadSlug && (
                <p
                  className={styles.threadExcerpt}
                  style={{
                    fontSize: "0.8rem",
                    opacity: 0.6,
                    marginTop: "0.25rem",
                  }}
                >
                  <Link
                    href={`/admin?auditoriaThread=${encodeURIComponent(report.threadSlug)}`}
                    style={{ textDecoration: "underline", color: "inherit" }}
                  >
                    Ver auditoria deste tópico
                  </Link>
                </p>
              )}
            </div>

            <div className={styles.countCell}>
              <span
                className={`${styles.badge} ${
                  report.status === "open"
                    ? styles.badgeOpen
                    : report.status === "resolved"
                      ? ""
                      : ""
                }`}
              >
                {report.status === "open"
                  ? "Aberto"
                  : report.status === "resolved"
                    ? "Resolvido"
                    : "Descartado"}
              </span>
            </div>

            <div className={styles.activityCell}>
              {report.status === "open" ? (
                <>
                  <button
                    onClick={() => setReportStatus(report.id, "resolved")}
                    disabled={isBusy(report.id)}
                    className={styles.btn}
                  >
                    {isBusy(report.id) ? "…" : "Resolver"}
                  </button>
                  <button
                    onClick={() => setReportStatus(report.id, "dismissed")}
                    disabled={isBusy(report.id)}
                    className={styles.btn}
                  >
                    {isBusy(report.id) ? "…" : "Descartar"}
                  </button>
                </>
              ) : (
                <span style={{ opacity: 0.5 }}>{USER_ROLE_LABELS.mod}</span>
              )}
            </div>
          </div>
        ))
      )}
    </section>
  );
}
