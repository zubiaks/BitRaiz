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

type LinkStep = "idle" | "method" | "email" | "otp" | "passkey" | "success";

type MethodItem = {
  id: string;
  label: string;
  associated: boolean;
  pending?: boolean;
};

function AssociationRow({
  method,
  onAssociate,
}: {
  method: MethodItem;
  onAssociate: (id: string) => void;
}) {
  const isDisabled = method.associated || Boolean(method.pending);

  return (
    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
      <span style={{ minWidth: 10 }}>{method.label}</span>
      {method.associated && (
        <span style={{ fontSize: "0.85rem", opacity: 0.75 }}>Associado</span>
      )}
      <button
        type="button"
        aria-label={
          method.associated
            ? `${method.label}: já associado`
            : method.pending
              ? `${method.label}: a associar`
              : `${method.label}: associar`
        }
        disabled={isDisabled}
        aria-disabled={isDisabled}
        aria-pressed={method.associated}
        title={
          method.associated
            ? `Este método já está associado`
            : method.pending
              ? "A associar…"
              : undefined
        }
        onClick={() => onAssociate(method.id)}
        style={{
          minWidth: 110,
          opacity: isDisabled ? 0.6 : 1,
          cursor: isDisabled ? "not-allowed" : "pointer",
        }}
      >
        {method.pending
          ? "A associar…"
          : method.associated
            ? "Já associado"
            : "Associar"}
      </button>
    </div>
  );
}

const METHOD_LABEL: Record<string, string> = {
  github: "GitHub",
  magic_link: "Link mágico",
  email_password: "E-mail e senha",
  passkey: "Passkey",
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

export default function AccountSecurity({
  googleEnabled = false,
}: {
  googleEnabled?: boolean;
}) {
  const [load, setLoad] = useState<Load>({
    identities: [],
    sessions: [],
    loading: true,
    signedIn: false,
    error: null,
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [link, setLink] = useState<{
    step: LinkStep;
    provider: string | null;
    email: string;
    challengeId: string | null;
    requiresOtp: boolean;
    error: string | null;
  }>({
    step: "idle",
    provider: null,
    email: "",
    challengeId: null,
    requiresOtp: false,
    error: null,
  });

  const [recovery, setRecovery] = useState<{
    step: "idle" | "generating" | "showing";
    codes: string[];
    error: string | null;
  }>({
    step: "idle",
    codes: [],
    error: null,
  });

  const [exportBusy, setExportBusy] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);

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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- [AccountSecurity.tsx] motivo: refresh() faz await e só então seta estado, por isso não há ciclo de estado síncrono | rever quando: chamar refresh() a partir de uma ação explícita em vez do efeito de montagem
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

  async function startLink(provider: string) {
    setLink((current) => ({
      ...current,
      step: "method",
      provider,
      error: null,
    }));
    if (provider === "github" || provider === "google") {
      setLink((current) => ({
        ...current,
        step: "success",
        error: null,
      }));
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- [AccountSecurity.tsx] motivo: navegação completa pós-associação para /definicoes, onde o Link não acomoda o redirecionamento | rever quando: a rota de associação passar a redirecionar com status 302 num endpoint próprio
      window.location.href = `/api/auth/${provider}?voltar=${encodeURIComponent(
        "/definicoes",
      )}`;
      return;
    }

    setLink((current) => ({ ...current, step: "email", error: null }));
  }

  async function requestOtpLink() {
    if (!link.email || !link.provider) return;
    setBusy("link-send");

    try {
      const response = await fetch("/api/auth/link/challenge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider: link.provider,
          providerSubject: link.email,
          email: link.email,
        }),
      });

      if (response.status === 403) {
        setLink((current) => ({
          ...current,
          step: "idle",
          error: REAUTH_MESSAGE,
        }));
        return;
      }

      if (response.status === 409) {
        setLink((current) => ({
          ...current,
          step: "idle",
          error:
            "Este e-mail já está associado a outra conta. Usa o método atual para entrar.",
        }));
        return;
      }

      if (!response.ok) {
        setLink((current) => ({
          ...current,
          step: "idle",
          error: "Não foi possível iniciar a ligação. Tenta outra vez.",
        }));
        return;
      }

      const json = (await response.json()) as {
        challengeId?: string;
        requiresOtp?: boolean;
        targetEmail?: string | null;
      };
      setLink((current) => ({
        ...current,
        step: json.requiresOtp ? "otp" : "success",
        challengeId: json.challengeId ?? null,
        requiresOtp: json.requiresOtp ?? false,
        error: null,
      }));
    } catch {
      setLink((current) => ({
        ...current,
        step: "idle",
        error: "Não foi possível iniciar a ligação. Tenta outra vez.",
      }));
    } finally {
      setBusy(null);
    }
  }

  async function completeOtpLink(code: string) {
    if (!link.challengeId) return;
    setBusy("link-verify");

    try {
      const response = await fetch("/api/auth/link/complete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId: link.challengeId, otpCode: code }),
      });

      if (response.status === 409) {
        setLink((current) => ({
          ...current,
          step: "otp",
          error:
            "O código está inválido ou a ligação já pertence a outra conta.",
        }));
        return;
      }

      if (!response.ok) {
        setLink((current) => ({
          ...current,
          step: "otp",
          error: "Não foi possível concluir a ligação. Tenta outra vez.",
        }));
        return;
      }

      setLink((current) => ({ ...current, step: "success", error: null }));
      await refresh();
    } catch {
      setLink((current) => ({
        ...current,
        step: "otp",
        error: "Não foi possível concluir a ligação. Tenta outra vez.",
      }));
    } finally {
      setBusy(null);
    }
  }

  async function startPasskeyRegistration() {
    setLink((current) => ({
      ...current,
      step: "passkey",
      provider: "passkey",
      error: null,
    }));
    setBusy("passkey-send");

    try {
      const response = await fetch("/api/auth/passkeys/register/options", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });

      if (response.status === 403) {
        setLink((current) => ({
          ...current,
          step: "idle",
          error: REAUTH_MESSAGE,
        }));
        return;
      }

      if (!response.ok) {
        setLink((current) => ({
          ...current,
          step: "idle",
          error: "Não foi possível iniciar o registo da passkey.",
        }));
        return;
      }

      const json = (await response.json()) as {
        challengeId?: string;
        rpId?: string;
        origin?: string;
        userId?: string;
        userName?: string;
        userDisplayName?: string;
      };

      const publicKey = {
        rp: { id: json.rpId, name: "BitRaiz" },
        user: {
          id: json.userId ?? "",
          name: json.userName ?? "",
          displayName: json.userDisplayName ?? "",
        },
        challenge: json.challengeId ?? "",
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          residentKey: "preferred",
          requireResidentKey: false,
          userVerification: "preferred",
        },
        timeout: 60000,
      };

      const credential = await (
        navigator.credentials as unknown as {
          create: (options: { publicKey: unknown }) => Promise<{
            id: string;
            rawId: ArrayBuffer | null;
            response: {
              attestationObject: ArrayBuffer | null;
              clientDataJSON: ArrayBuffer | null;
            };
            type: string;
          }>;
        }
      ).create({ publicKey });

      const response2 = await fetch("/api/auth/passkeys/register/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: credential.id,
          rawId: credential.rawId
            ? Array.from(new Uint8Array(credential.rawId))
                .map((b) => b.toString(16).padStart(2, "0"))
                .join("")
            : "",
          response: {
            attestationObject: credential.response.attestationObject
              ? Array.from(
                  new Uint8Array(credential.response.attestationObject),
                )
                  .map((b) => b.toString(16).padStart(2, "0"))
                  .join("")
              : "",
            clientDataJSON: credential.response.clientDataJSON
              ? Array.from(new Uint8Array(credential.response.clientDataJSON))
                  .map((b) => b.toString(16).padStart(2, "0"))
                  .join("")
              : "",
          },
          type: credential.type,
        }),
      });

      if (response2.status === 409) {
        setLink((current) => ({
          ...current,
          step: "idle",
          error: "Esta passkey já está registada.",
        }));
        return;
      }

      if (!response2.ok) {
        setLink((current) => ({
          ...current,
          step: "idle",
          error: "Não foi possível concluir o registo da passkey.",
        }));
        return;
      }

      setLink((current) => ({ ...current, step: "success", error: null }));
      await refresh();
    } catch {
      setLink((current) => ({
        ...current,
        step: "idle",
        error: "Não foi possível concluir o registo da passkey.",
      }));
    } finally {
      setBusy(null);
    }
  }

  async function generateRecoveryCodes() {
    setRecovery((current) => ({ ...current, step: "generating", error: null }));
    setBusy("recovery-gen");

    try {
      const response = await fetch("/api/auth/recovery-codes/regenerate", {
        method: "POST",
      });

      if (!response.ok) {
        setRecovery((current) => ({
          ...current,
          step: "idle",
          error: "Não foi possível gerar os códigos.",
        }));
        return;
      }

      const json = (await response.json()) as {
        codes?: string[];
        count?: number;
      };

      setRecovery((current) => ({
        ...current,
        step: "showing",
        codes: json.codes ?? [],
        error: null,
      }));
    } catch {
      setRecovery((current) => ({
        ...current,
        step: "idle",
        error: "Não foi possível gerar os códigos.",
      }));
    } finally {
      setBusy(null);
    }
  }

  async function exportarDados() {
    setExportBusy(true);
    setExportError(null);
    try {
      const response = await fetch("/api/auth/exportar", { cache: "no-store" });
      if (response.status === 403) {
        setExportError(
          await errorMessage(
            response,
            "Não foi possível exportar os teus dados. Tenta novamente.",
          ),
        );
        return;
      }
      if (!response.ok) {
        setExportError(
          "Não foi possível exportar os teus dados. Tenta novamente.",
        );
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        response.headers
          .get("content-disposition")
          ?.match(/filename="([^"]+)"/)?.[1] ?? "bitraiz-export.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setExportError("Sem ligação. Tenta novamente em instantes.");
    } finally {
      setExportBusy(false);
    }
  }

  function cancelLink() {
    setLink({
      step: "idle",
      provider: null,
      email: "",
      challengeId: null,
      requiresOtp: false,
      error: null,
    });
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
  const associatedProviders = new Set(
    load.identities.map((identity) => identity.provider),
  );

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

        {link.error ? (
          <p className="error" role="alert">
            {link.error}
          </p>
        ) : null}

        <fieldset
          disabled={
            busy !== null && busy !== "link-send" && busy !== "link-verify"
          }
          style={{ display: "grid", gap: "0.75rem", marginTop: "0.5rem" }}
        >
          <legend style={{ fontWeight: 600 }}>
            Associar novo método de entrada
          </legend>

          {link.step === "idle" ? (
            <>
              {!associatedProviders.has("google") && googleEnabled ? (
                <AssociationRow
                  method={{
                    id: "google",
                    label: "Google",
                    associated: false,
                  }}
                  onAssociate={() => void startLink("google")}
                />
              ) : null}
              {!associatedProviders.has("github") ? (
                <AssociationRow
                  method={{
                    id: "github",
                    label: "GitHub",
                    associated: false,
                  }}
                  onAssociate={() => void startLink("github")}
                />
              ) : null}
              {!associatedProviders.has("magic_link") ? (
                <AssociationRow
                  method={{
                    id: "magic_link",
                    label: "Link mágico",
                    associated: false,
                  }}
                  onAssociate={() => void startLink("magic_link")}
                />
              ) : null}
              {!associatedProviders.has("passkey") ? (
                <AssociationRow
                  method={{
                    id: "passkey",
                    label: "Passkey",
                    associated: false,
                    pending: busy === "passkey-send",
                  }}
                  onAssociate={() => void startPasskeyRegistration()}
                />
              ) : null}
            </>
          ) : null}

          {link.step === "email" ? (
            <>
              <label htmlFor="link-email">E-mail para associar</label>
              <input
                id="link-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="nome@exemplo.pt"
                value={link.email}
                onChange={(event) =>
                  setLink((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                disabled={busy === "link-send"}
                required
              />
              <button
                type="button"
                onClick={() => void requestOtpLink()}
                disabled={busy === "link-send" || !link.email}
              >
                {busy === "link-send" ? "A enviar…" : "Enviar código"}
              </button>
            </>
          ) : null}

          {link.step === "otp" ? (
            <>
              <label htmlFor="link-otp">
                Código de 6 dígitos enviado para {link.email}
              </label>
              <input
                id="link-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="123456"
                maxLength={6}
                value=""
                onChange={(event) => {
                  const digits = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6);
                  // O código é passado diretamente no submit; o estado local só serve para limitar o input.
                  void digits;
                }}
                disabled={busy === "link-verify"}
                required
              />
              <button
                type="button"
                onClick={() => {
                  const input = document.getElementById(
                    "link-otp",
                  ) as HTMLInputElement | null;
                  void completeOtpLink(input?.value ?? "");
                }}
                disabled={busy === "link-verify"}
              >
                {busy === "link-verify"
                  ? "A verificar…"
                  : "Associar com código"}
              </button>
            </>
          ) : null}

          {link.step === "passkey" ? (
            <p className="note">
              A passkey está a ser registada no seu dispositivo. Confirme com o
              leitor biométrico, PIN ou chave de segurança quando o browser
              pedir.
            </p>
          ) : null}

          {link.step === "success" ? (
            <p className="note" role="status">
              Método associado com sucesso. A lista foi atualizada.
            </p>
          ) : null}

          {link.step === "idle" ? null : (
            <button
              type="button"
              onClick={() => void cancelLink()}
              disabled={busy !== null}
            >
              Cancelar
            </button>
          )}
        </fieldset>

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
            {load.sessions.map((session) => {
              const created = new Date(session.createdAt);
              const lastSeen = new Date(session.lastSeenAt);
              const fmt = (d: Date) =>
                d.toLocaleString("pt-PT", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });
              return (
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
                  <span
                    style={{
                      fontSize: "0.78rem",
                      opacity: 0.65,
                      marginRight: "0.5rem",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Criado {fmt(created)} · Último uso {fmt(lastSeen)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void revoke(session.id)}
                    disabled={busy !== null}
                    aria-label={`Terminar ${
                      session.isCurrent ? "esta" : "essa"
                    } sessão`}
                  >
                    {busy === `revoke:${session.id}`
                      ? "A terminar…"
                      : "Terminar"}
                    <span className="sr-only">
                      {" "}
                      {session.isCurrent ? "esta sessão" : "essa sessão"}
                    </span>
                  </button>
                </li>
              );
            })}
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

      <fieldset
        disabled={busy !== null}
        style={{ display: "grid", gap: "0.75rem", marginTop: "0.5rem" }}
      >
        <legend style={{ fontWeight: 600 }}>Códigos de recuperação</legend>
        <p className="note">
          Os códigos de recuperação permitem entrar se não tiver acesso à
          passkey. Gera um lote e guarda-os num sítio seguro. Cada código serve
          uma só vez.
        </p>

        {recovery.step === "idle" ? (
          <button
            type="button"
            onClick={() => void generateRecoveryCodes()}
            disabled={busy === "recovery-gen"}
          >
            {busy === "recovery-gen"
              ? "A gerar…"
              : "Gerar códigos de recuperação"}
          </button>
        ) : null}

        {recovery.step === "showing" && recovery.codes.length > 0 ? (
          <>
            <p className="note" role="status">
              {recovery.codes.length} código(s) gerado(s). Copie-os agora — não
              serão mostrados novamente.
            </p>
            <ul
              style={{
                display: "grid",
                gap: "0.5rem",
                margin: 0,
                paddingLeft: 0,
                listStyle: "none",
              }}
            >
              {recovery.codes.map((code) => (
                <li key={code} style={{ fontFamily: "monospace" }}>
                  {code}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() =>
                setRecovery({ step: "idle", codes: [], error: null })
              }
            >
              Fechar
            </button>
          </>
        ) : null}

        {recovery.error ? (
          <p className="error" role="alert">
            {recovery.error}
          </p>
        ) : null}
      </fieldset>

      <fieldset
        disabled={exportBusy || busy !== null}
        style={{ display: "grid", gap: "0.75rem", marginTop: "0.5rem" }}
      >
        <legend style={{ fontWeight: 600 }}>Exportar os teus dados</legend>
        <p className="note">
          Descarrega um ficheiro JSON com uma cópia do teu perfil, identidades
          ligadas, sessões ativas, eventos de auditoria e contribuições. Não
          inclui senhas, chaves nem códigos de recuperação.
        </p>

        {exportError ? (
          <p className="error" role="alert">
            {exportError}
          </p>
        ) : null}

        <button
          type="button"
          onClick={() => void exportarDados()}
          disabled={exportBusy || busy !== null}
        >
          {exportBusy ? "A exportar…" : "Exportar dados (JSON)"}
        </button>
      </fieldset>
    </div>
  );
}
