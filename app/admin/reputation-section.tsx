"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/components/forum/Forum.module.css";

type Penalty = {
  id: string;
  userId: string;
  handle: string;
  displayName: string;
  karmaDelta: number;
  pointsDelta: number;
  reason: string;
  actorId: string;
  createdAt: string;
};

type ReputationSectionProps = {
  initialPenalties: Penalty[];
};

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export function ReputationSection({ initialPenalties }: ReputationSectionProps) {
  const router = useRouter();
  const [penalties, setPenalties] = useState<Penalty[]>(initialPenalties);
  const [userId, setUserId] = useState("");
  const [karma, setKarma] = useState("0");
  const [points, setPoints] = useState("0");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadPenalties() {
    try {
      const res = await fetch("/api/admin/reputation", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { penalties?: Penalty[] };
      if (Array.isArray(data.penalties)) setPenalties(data.penalties);
    } catch {
      // Silencioso: o form continua a funcionar sem a lista atualizada.
    }
  }

  async function applyPenalty() {
    setError(null);
    setSuccess(null);
    if (!userId.trim()) {
      setError("Indique o ID do utilizador.");
      return;
    }
    if (!reason.trim()) {
      setError("Indique o motivo do castigo.");
      return;
    }
    const karmaValue = Number(karma || 0);
    const pointsValue = Number(points || 0);
    if (!Number.isFinite(karmaValue) || !Number.isFinite(pointsValue)) {
      setError("Valores inválidos.");
      return;
    }
    if (karmaValue === 0 && pointsValue === 0) {
      setError("Indique karma ou pontos a retirar.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/admin/reputation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId.trim(),
          karma: Math.trunc(karmaValue),
          points: Math.trunc(pointsValue),
          reason: reason.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? `Erro ${res.status}`);
        return;
      }
      setSuccess(
        `Castigo aplicado: −${data.karmaRemoved} karma, −${data.pointsRemoved} pontos.`,
      );
      setUserId("");
      setKarma("0");
      setPoints("0");
      setReason("");
      await loadPenalties();
      router.refresh();
    } catch {
      setError("Erro de rede ao aplicar o castigo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.board} aria-label="Castigos de reputação">
      <h2 className={styles.title} style={{ fontSize: "1.2rem" }}>
        Castigos de reputação
      </h2>
      <p className={styles.threadExcerpt}>
        Retire karma e/ou pontos de um utilizador com motivo. Os valores nunca
        levam o saldo abaixo de zero e tudo fica auditado.
      </p>

      {error && (
        <p style={{ color: "var(--destructive)", margin: "0.5rem 0" }}>{error}</p>
      )}
      {success && (
        <p style={{ color: "var(--success)", margin: "0.5rem 0" }}>{success}</p>
      )}

      <div className={styles.row}>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="ID do utilizador"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className={styles.input}
          />
          <input
            type="number"
            min={0}
            placeholder="Karma a retirar"
            value={karma}
            onChange={(e) => setKarma(e.target.value)}
            className={styles.input}
          />
          <input
            type="number"
            min={0}
            placeholder="Pontos a retirar"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            className={styles.input}
          />
          <input
            type="text"
            placeholder="Motivo do castigo"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={styles.input}
          />
          <button
            type="button"
            disabled={busy}
            onClick={applyPenalty}
            className={styles.btn}
          >
            {busy ? "…" : "Aplicar castigo"}
          </button>
        </div>
      </div>

      <div className={styles.boardHead}>
        <span>Utilizador</span>
        <span>Karma</span>
        <span>Pontos</span>
        <span>Motivo</span>
        <span>Data</span>
        <span>Ações</span>
      </div>

      {penalties.length === 0 ? (
        <div className={styles.row}>
          <p className={styles.threadExcerpt}>
            Nenhum castigo de reputação aplicado ainda.
          </p>
        </div>
      ) : (
        penalties.map((penalty) => (
          <div key={penalty.id} className={styles.row}>
            <div>
              <strong>{penalty.displayName}</strong> ({penalty.handle})
              <br />
              <span style={{ fontSize: "0.8rem", opacity: 0.7 }}>
                {penalty.userId}
              </span>
            </div>
            <div className={styles.countCell}>
              <strong>{penalty.karmaDelta}</strong>
              <span>karma</span>
            </div>
            <div className={styles.countCell}>
              <strong>{penalty.pointsDelta}</strong>
              <span>pontos</span>
            </div>
            <div className={styles.activityCell}>
              <p className={styles.threadExcerpt}>{penalty.reason}</p>
            </div>
            <div className={styles.activityCell}>
              <strong>{formatDate(penalty.createdAt)}</strong>
              <span>{penalty.actorId}</span>
            </div>
            <div className={styles.activityCell}>
              <button
                type="button"
                className={styles.btn}
                onClick={() => {
                  setUserId(penalty.userId);
                  setKarma("0");
                  setPoints("0");
                  setReason("");
                }}
              >
                Usar alvo
              </button>
            </div>
          </div>
        ))
      )}
    </section>
  );
}