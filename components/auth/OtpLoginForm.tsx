"use client";

import { useState, type FormEvent } from "react";

type Props = {
  returnTo?: string;
};

export function OtpLoginForm({ returnTo = "/perfil" }: Props) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);
    setMessage("");

    try {
      if (!sent) {
        const response = await fetch("/api/auth/otp", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
          message?: string;
        } | null;

        if (response.status === 429) {
          setError("Muitos pedidos. Tenta novamente em alguns minutos.");
          return;
        }

        if (response.status === 400) {
          setError(
            payload?.error === "invalido"
              ? "Escreve um endereço de e-mail válido."
              : "Não foi possível enviar o código. Tenta outra vez.",
          );
          return;
        }

        if (!response.ok) {
          setError(
            payload?.error === "indisponivel"
              ? "O login por e-mail ainda não está disponível neste servidor."
              : "Não foi possível enviar o código. Tenta outra vez.",
          );
          return;
        }

        setSent(true);
        setMessage(
          "Se este endereço puder receber correio, enviámos um código de 6 dígitos. Verifica a caixa de entrada e a pasta de spam.",
        );
        return;
      }

      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, code, returnTo }),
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

      if (response.status === 429) {
        setError("Muitos pedidos. Tenta novamente em alguns minutos.");
        return;
      }

      if (response.status === 409) {
        setError(
          "Este e-mail já está associado a uma conta. Entra com o método atual.",
        );
        return;
      }

      if (payload?.error === "invalido") {
        setError(
          "O código é inválido ou expirou. Pedir um novo código para continuar.",
        );
        return;
      }

      setError("Não foi possível entrar com este código. Tenta outra vez.");
    } catch {
      setError("Não foi possível enviar o código. Tenta outra vez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <div className="field">
        <label htmlFor="otp-email">E-mail</label>
        <input
          id="otp-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nome@exemplo.pt"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={busy}
          required
        />
      </div>

      {sent ? (
        <div className="field">
          <label htmlFor="otp-code">Código de 6 dígitos</label>
          <input
            id="otp-code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="123456"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            disabled={busy}
            required
          />
        </div>
      ) : null}

      <button className="actionPrimary" type="submit" disabled={busy}>
        {busy ? "A processar..." : sent ? "Entrar com código" : "Enviar código"}
      </button>

      {message ? (
        <p className="note" role="status">
          {message}
        </p>
      ) : null}

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      {sent ? (
        <button
          className="actionGhost"
          type="button"
          onClick={() => {
            setSent(false);
            setCode("");
            setMessage("");
          }}
          disabled={busy}
        >
          Pedir outro código
        </button>
      ) : null}
    </form>
  );
}
