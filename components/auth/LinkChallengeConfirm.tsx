"use client";

/**
 * BitRaiz — confirma a ligação de uma nova identidade a uma conta já
 * autenticada.
 *
 * O utilizador está logado (ex.: via GitHub) e acaba de autorizar outro
 * provedor (ex.: Google). O callback de OAuth detetou que a identidade não
 * existe e devolveu `challenge_required`, redirecionando para
 * `/entrar?estado=ligacao&desafio=<challengeId>`. O token do desafio viaja
 * numa cookie httpOnly (`bitraiz_desafio_token`), que o servidor lê na
 * rota de conclusão; o cliente só envia o `challengeId`.
 */

import { useEffect, useState } from "react";
import Link from "next/link";

type Props = {
  challengeId: string;
  returnTo: string;
};

export default function LinkChallengeConfirm({ challengeId, returnTo }: Props) {
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch("/api/auth/link/complete", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ challengeId }),
        });

        if (response.ok) {
          setDone(true);
          window.location.assign(returnTo);
          return;
        }

        const payload = (await response.json().catch(() => null)) as {
          error?: string;
          message?: string;
        } | null;

        if (payload?.error === "conflito") {
          setError(
            "Não foi possível associar esta conta: ela já pertence a outra conta ou o desafio expirou.",
          );
          return;
        }

        setError(
          payload?.message ||
            "Não foi possível concluir a associação. Tenta outra vez.",
        );
      } catch {
        setError("Não foi possível concluir a associação. Verifica a ligação.");
      } finally {
        setBusy(false);
      }
    })();
  }, [challengeId, returnTo]);

  if (done) {
    return (
      <div className="stack">
        <p className="note" role="status">
          Conta associada com sucesso. A redirecionar…
        </p>
      </div>
    );
  }

  return (
    <div className="stack">
      <p className="lede">
        Vai associar a tua conta a este método de entrada. Confirma para
        completar a ligação.
      </p>

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      {busy && !error ? <p className="note">A associar…</p> : null}

      {!busy && !error && !done ? (
        <button className="actionPrimary" type="button">
          Tentar novamente
        </button>
      ) : null}

      <p>
        <Link className="actionGhost" href="/entrar">
          Cancelar e entrar com outro método
        </Link>
      </p>
    </div>
  );
}
