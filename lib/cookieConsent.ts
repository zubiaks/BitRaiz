import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@/lib/site";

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
    const parsed = JSON.parse(raw) as Partial<CookieConsent>;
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
  if (typeof window === "undefined") return null;
  const raw =
    window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) ??
    window.localStorage.getItem(LEGACY_STORAGE_KEYS.cookieConsent);
  return parseCookieConsent(raw);
}

export function notifyCookieConsent(consent: CookieConsent) {
  window.dispatchEvent(
    new CustomEvent<CookieConsent>(COOKIE_CONSENT_EVENT, { detail: consent }),
  );
}
