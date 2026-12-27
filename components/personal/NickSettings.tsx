"use client";

import { useCallback, useState } from "react";

type NickProps = {
  currentNick: string | null;
  handle: string;
};

export default function NickSettings({ currentNick, handle }: NickProps) {
  const [nick, setNick] = useState(currentNick ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const save = useCallback(async () => {
    const value = nick.trim();
    setBusy(true);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/nick", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nick: value || null }),
      });

      const json = (await response.json().catch(() => ({}))) as {
        nick?: string | null;
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setMessage({
          kind: "error",
          text: json.message || json.error || "Não foi possível gravar o nick.",
        });
        return;
      }

      setMessage({ kind: "ok", text: "Nick gravado com sucesso." });
    } catch {
      setMessage({
        kind: "error",
        text: "Sem ligação. Tenta novamente em instantes.",
      });
    } finally {
      setBusy(false);
    }
  }, [nick]);

  const limpar = useCallback(() => {
    setNick("");
  }, []);

  return (
    <fieldset
      disabled={busy}
      style={{ display: "grid", gap: "0.75rem", marginTop: "0.5rem" }}
    >
      <legend style={{ fontWeight: 600 }}>Nick público (BitRaiz)</legend>
      <p className="note">
        O nick é o teu nome público no fórum e no perfil. É único: ninguém mais
        pode usar o mesmo. Quando não defines nick, usa-se o teu nome da conta (
        {handle}).
      </p>
      <div style={{ display: "grid", gap: "0.5rem" }}>
        <label htmlFor="nick-input">Nick</label>
        <input
          id="nick-input"
          type="text"
          maxLength={30}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="exemplo: zubiaks"
          value={nick}
          onChange={(event) => setNick(event.target.value)}
          disabled={busy || !!currentNick}
        />
        <p className="note" style={{ fontSize: "0.8rem", margin: 0 }}>
          De 3 a 30 caracteres. Só letras, números, traços e underline.
          {currentNick ? " Depois de definido, não pode ser alterado." : ""}
        </p>
      </div>
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy || !!currentNick}
        >
          {busy ? "A gravar…" : "Gravar nick"}
        </button>
        {currentNick ? null : (
          <button type="button" onClick={() => void limpar()} disabled={busy}>
            Limpar nick
          </button>
        )}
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
