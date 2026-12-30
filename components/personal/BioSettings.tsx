"use client";

import { useCallback, useState } from "react";

const MAX_BIO = 280;

type BioProps = {
  currentBio: string | null;
};

export default function BioSettings({ currentBio }: BioProps) {
  const [bio, setBio] = useState(currentBio ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const save = useCallback(async () => {
    const value = bio.trim();
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/bio", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio: value || null }),
      });

      const json = (await response.json().catch(() => ({}))) as {
        bio?: string | null;
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setMessage({
          kind: "error",
          text: json.message || json.error || "Não foi possível gravar a bio.",
        });
        return;
      }

      setMessage({ kind: "ok", text: "Bio gravada com sucesso." });
    } catch {
      setMessage({
        kind: "error",
        text: "Sem ligação. Tenta novamente em instantes.",
      });
    } finally {
      setBusy(false);
    }
  }, [bio]);

  const limpar = useCallback(() => {
    setBio("");
  }, []);

  return (
    <fieldset
      disabled={busy}
      style={{ display: "grid", gap: "0.75rem", marginTop: "0.5rem" }}
    >
      <legend style={{ fontWeight: 600 }}>Bio pública</legend>
      <p className="note">
        Uma frase curta que aparece no teu perfil público. Máx. 280 carateres.
      </p>
      <div style={{ display: "grid", gap: "0.5rem" }}>
        <label htmlFor="bio-input">Bio</label>
        <textarea
          id="bio-input"
          rows={3}
          maxLength={280}
          placeholder="exemplo: Apaixonado por redes e Linux."
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          disabled={busy}
        />
        <p className="note" style={{ fontSize: "0.8rem", margin: 0 }}>
          {bio.length}/{MAX_BIO} carateres.
        </p>
      </div>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <button type="button" onClick={() => void save()} disabled={busy}>
          {busy ? "A gravar…" : "Gravar bio"}
        </button>
        <button
          type="button"
          onClick={() => void limpar()}
          disabled={busy || !bio}
        >
          Limpar bio
        </button>
      </div>
      {message ? (
        <p
          className={message.kind === "ok" ? "note" : "error"}
          role={message.kind === "ok" ? "status" : "alert"}
        >
          {message.text}
        </p>
      ) : null}
    </fieldset>
  );
}
