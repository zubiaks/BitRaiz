import {
  LEGACY_STORAGE_KEYS,
  STORAGE_KEYS,
  readMigratedStorage,
} from "@/lib/site";

export const COOKIE_CONSENT_STORAGE_KEY = STORAGE_KEYS.cookieConsent;
export const COOKIE_CONSENT_VERSION = "1.0";
export const COOKIE_CONSENT_EVENT = "bitraiz:cookie-consent";

export type CookieConsent = {
  version: string;
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  decidedAt: string;
};

export function parseCookieConsent(raw: string | null): CookieConsent | null {
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsent> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.version !== COOKIE_CONSENT_VERSION) return null;

    return {
      version: COOKIE_CONSENT_VERSION,
      necessary: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
      decidedAt: typeof parsed.decidedAt === "string" ? parsed.decidedAt : "",
    };
  } catch {
    return null;
  }
}

/**
 * Lê o consentimento guardado, aceitando a chave da identidade anterior.
 *
 * Quem já tinha decidido não volta a ver o aviso só porque o projeto mudou
 * de nome.
 */
export function readCookieConsent(): CookieConsent | null {
  const raw = readMigratedStorage(
    COOKIE_CONSENT_STORAGE_KEY,
    LEGACY_STORAGE_KEYS.cookieConsent,
  );
  return parseCookieConsent(raw);
}

/**
 * Guarda e notifica o consentimento de cookies com proteção contra
 * browsers sem `localStorage` disponível.
 */
export function writeCookieConsent(consent: CookieConsent): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      COOKIE_CONSENT_STORAGE_KEY,
      JSON.stringify(consent),
    );
  } catch {
    // Sem armazenamento persistente: o evento abaixo mantém a sessão atualizada.
  }

  notifyCookieConsent(consent);
}

export function notifyCookieConsent(consent: CookieConsent) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent<CookieConsent>(COOKIE_CONSENT_EVENT, { detail: consent }),
  );
}
