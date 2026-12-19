"use client";

import { useState } from "react";

type Props = {
  token: string;
  returnTo: string;
};

export function ConfirmMagicLink({ token, returnTo }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/magic-link/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, returnTo }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        redirect?: string;
        error?: string;
      } | null;

      if (response.ok && payload?.ok && payload.redirect) {
        window.location.assign(payload.redirect);
        return;
      }

      if (payload?.error === "email_em_uso") {
        setError(
          "Este e-mail já está associado a uma conta. Entra com o método atual.",
        );
        return;
      }

      if (payload?.error === "invalido") {
        setError(
          "O link é inválido ou expirou. Pedir um novo link para continuar.",
        );
        return;
      }

      setError("Não foi possível entrar com este link. Tenta outra vez.");
    } catch {
      setError("Não foi possível entrar com este link. Tenta outra vez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <p className="note">
        Confirma o início de sessão com o link que enviaste para o teu e-mail.
        Este link só pode ser usado uma vez.
      </p>

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      <button
        className="actionPrimary"
        type="button"
        onClick={confirm}
        disabled={busy}
      >
        {busy ? "A entrar..." : "Entrar"}
      </button>

      <a className="actionGhost" href="/entrar">
        Pedir outro link ou código
      </a>
    </div>
  );
}
