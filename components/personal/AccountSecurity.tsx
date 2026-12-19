"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { REAUTH_ERROR, REAUTH_MESSAGE } from "@/lib/auth/step-up";

type Identity = {
  id: string;
  provider: string;
  label: string;
};

type Session = {
  id: string;
  authMethod: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

type Load = {
  identities: Identity[];
  sessions: Session[];
  loading: boolean;
  signedIn: boolean;
  error: string | null;
};

const METHOD_LABEL: Record<string, string> = {
  github: "GitHub",
  magic_link: "Link mágico",
  email_password: "E-mail e senha",
};

async function errorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const payload = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return payload?.error === REAUTH_ERROR ? REAUTH_MESSAGE : fallback;
}

function methodLabel(method: string): string {
  return METHOD_LABEL[method] ?? method;
}

export default function AccountSecurity() {
  const [load, setLoad] = useState<Load>({
    identities: [],
    sessions: [],
    loading: true,
    signedIn: false,
    error: null,
  });
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoad((current) => ({ ...current, loading: true, error: null }));
    try {
      const [identitiesResponse, sessionsResponse] = await Promise.all([
        fetch("/api/auth/identities", { cache: "no-store" }),
        fetch("/api/auth/sessions", { cache: "no-store" }),
      ]);

      if (
        identitiesResponse.status === 401 ||
        sessionsResponse.status === 401
      ) {
        setLoad({
          identities: [],
          sessions: [],
          loading: false,
          signedIn: false,
          error: null,
        });
        return;
      }

      if (!identitiesResponse.ok || !sessionsResponse.ok) {
        setLoad((current) => ({
          ...current,
          loading: false,
          error: "Não foi possível carregar a conta e as sessões.",
        }));
        return;
      }

      const identitiesJson = (await identitiesResponse.json()) as {
        identities: Identity[];
      };
      const sessionsJson = (await sessionsResponse.json()) as {
        sessions: Session[];
      };

      setLoad({
        identities: identitiesJson.identities ?? [],
        sessions: sessionsJson.sessions ?? [],
        loading: false,
        signedIn: true,
        error: null,
      });
    } catch {
      setLoad((current) => ({
        ...current,
        loading: false,
        error: "Sem ligação. Tenta novamente em instantes.",
      }));
    }
  }, []);

  useEffect(() => {
    // Carregamento inicial: o fetch é externo e o estado é atualizado dentro
    // dele; a regra do React não deve bloquear este efeito de montagem.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  async function unlink(identityId: string) {
    setBusy(`unlink:${identityId}`);
    setLoad((current) => ({ ...current, error: null }));
    try {
      const response = await fetch(`/api/auth/identities/${identityId}`, {
        method: "DELETE",
      });
      if (response.status === 409) {
        setLoad((current) => ({
          ...current,
          error: "Não podes desassociar o último método de entrada.",
        }));
      } else if (!response.ok) {
        const message = await errorMessage(
          response,
          "Não foi possível desassociar esse método.",
        );
        setLoad((current) => ({ ...current, error: message }));
      } else {
        await refresh();
      }
    } finally {
      setBusy(null);
    }
  }

  async function revoke(sessionId: string) {
    setBusy(`revoke:${sessionId}`);
    setLoad((current) => ({ ...current, error: null }));
    try {
      const response = await fetch(
        `/api/auth/sessions?id=${encodeURIComponent(sessionId)}`,
        { method: "DELETE" },
      );
      if (response.status === 404) {
        setLoad((current) => ({
          ...current,
          error: "Essa sessão já não existe.",
        }));
      } else if (!response.ok) {
        const message = await errorMessage(
          response,
          "Não foi possível terminar essa sessão.",
        );
        setLoad((current) => ({ ...current, error: message }));
      } else {
        await refresh();
      }
    } finally {
      setBusy(null);
    }
  }

  async function revokeAll() {
    const confirmed = window.confirm(
      "Terminar todas as sessões, incluindo esta? Vais precisar de entrar outra vez.",
    );
    if (!confirmed) return;

    setBusy("revoke-all");
    setLoad((current) => ({ ...current, error: null }));
    try {
      const response = await fetch("/api/auth/sessions?all=1", {
        method: "DELETE",
      });
      if (response.ok) {
        setLoad({
          identities: [],
          sessions: [],
          loading: false,
          signedIn: false,
          error: null,
        });
      } else {
        const message = await errorMessage(
          response,
          "Não foi possível terminar todas as sessões.",
        );
        setLoad((current) => ({ ...current, error: message }));
      }
    } finally {
      setBusy(null);
    }
  }

  if (load.loading) {
    return <p role="status">A carregar a conta e as sessões…</p>;
  }

  if (!load.signedIn) {
    return (
      <p>
        <Link href="/entrar?voltar=/definicoes">Entrar com o GitHub</Link> para
        ver e gerir os teus métodos de entrada e sessões.
      </p>
    );
  }

  const lastIdentity = load.identities.length <= 1;

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      {load.error ? (
        <p className="error" role="alert">
          {load.error}
        </p>
      ) : null}

      <fieldset
        disabled={busy !== null}
        style={{ display: "grid", gap: "0.75rem" }}
      >
        <legend style={{ fontWeight: 600 }}>Métodos de entrada</legend>

        {load.identities.length === 0 ? (
          <p className="note">Ainda não há métodos de entrada associados.</p>
        ) : (
          <ul
            style={{
              display: "grid",
              gap: "0.5rem",
              margin: 0,
              paddingLeft: "1.25rem",
            }}
          >
            {load.identities.map((identity) => (
              <li
                key={identity.id}
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <span>{identity.label}</span>
                <button
                  type="button"
                  onClick={() => void unlink(identity.id)}
                  disabled={lastIdentity || busy !== null}
                  aria-label={`Desassociar ${identity.label}`}
                >
                  {busy === `unlink:${identity.id}`
                    ? "A desassociar…"
                    : "Desassociar"}
                  <span className="sr-only"> {identity.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {lastIdentity ? (
          <p className="note">
            És o único método de entrada. Associa outro antes de poder
            desassociar este.
          </p>
        ) : null}

        <legend style={{ fontWeight: 600, marginTop: "0.5rem" }}>
          Sessões ativas
        </legend>

        {load.sessions.length === 0 ? (
          <p className="note">Não há sessões ativas.</p>
        ) : (
          <ul
            style={{
              display: "grid",
              gap: "0.5rem",
              margin: 0,
              paddingLeft: "1.25rem",
            }}
          >
            {load.sessions.map((session) => (
              <li
                key={session.id}
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <span>
                  {methodLabel(session.authMethod)}
                  {session.isCurrent ? " · sessão atual" : ""}
                </span>
                <button
                  type="button"
                  onClick={() => void revoke(session.id)}
                  disabled={busy !== null}
                  aria-label={`Terminar ${
                    session.isCurrent ? "esta" : "essa"
                  } sessão`}
                >
                  {busy === `revoke:${session.id}` ? "A terminar…" : "Terminar"}
                  <span className="sr-only">
                    {" "}
                    {session.isCurrent ? "esta sessão" : "essa sessão"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={() => void revokeAll()}
          disabled={busy !== null}
        >
          {busy === "revoke-all" ? "A terminar…" : "Terminar todas as sessões"}
        </button>
      </fieldset>
    </div>
  );
}
