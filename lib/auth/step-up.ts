import type { AuthSessionRecord } from "@/lib/auth/identities";

export const STEP_UP_MINUTES = 15;
export const STEP_UP_MS = STEP_UP_MINUTES * 60 * 1000;

export const REAUTH_ERROR = "reauth_required";
export const REAUTH_MESSAGE =
  "Esta ação exige uma autenticação recente. Termina esta sessão e entra outra vez.";

/** `true` só quando a sessão foi autenticada menos de 15 minutos antes. */
export function isStepUpFresh(
  session: Pick<AuthSessionRecord, "authenticatedAt">,
  now = Date.now(),
): boolean {
  const authenticatedAt = Date.parse(session.authenticatedAt);
  return !Number.isNaN(authenticatedAt) && now - authenticatedAt < STEP_UP_MS;
}
