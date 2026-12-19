"use client";

import { useState, type FormEvent } from "react";

type Status = "idle" | "sending" | "sent" | "error";

export function EmailLoginForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (status === "sending") return;

    setStatus("sending");
    setMessage("");

    try {
      const response = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;

      if (response.ok) {
        setStatus("sent");
        setMessage(
          "Se este endereço puder receber correio, enviámos um link de acesso. Verifica a caixa de entrada e a pasta de spam.",
        );
        return;
      }

      if (response.status === 429) {
        setStatus("error");
        setMessage("Muitos pedidos. Tenta novamente em alguns minutos.");
        return;
      }

      if (response.status === 503) {
        setStatus("error");
        setMessage(
          "O login por e-mail ainda não está disponível neste servidor.",
        );
        return;
      }

      setStatus("error");
      setMessage(
        payload?.error === "invalido"
          ? "Escreve um endereço de e-mail válido."
          : "Não foi possível enviar o link. Tenta outra vez.",
      );
    } catch {
      setStatus("error");
      setMessage("Não foi possível enviar o link. Tenta outra vez.");
    }
  }

  const locked = status === "sending" || status === "sent";

  return (
    <form onSubmit={submit} className="stack">
      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nome@exemplo.pt"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={locked}
          required
        />
      </div>

      <button className="actionPrimary" type="submit" disabled={locked}>
        {status === "sending"
          ? "A enviar..."
          : status === "sent"
            ? "Enviado"
            : "Enviar link"}
      </button>

      {status === "sent" ? (
        <p className="note" role="status">
          {message}
        </p>
      ) : null}

      {status === "error" ? (
        <p className="error" role="alert">
          {message}
        </p>
      ) : null}
    </form>
  );
}
