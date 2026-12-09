export const COOKIE_CONSENT_STORAGE_KEY = "camada-zero-cookie-consent-v1";
export const COOKIE_CONSENT_VERSION = "1.0";
export const COOKIE_CONSENT_EVENT = "camada-zero:cookie-consent";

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

export function readCookieConsent(): CookieConsent | null {
  if (typeof window === "undefined") return null;
  return parseCookieConsent(
    window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY),
  );
}

export function notifyCookieConsent(consent: CookieConsent) {
  window.dispatchEvent(
    new CustomEvent<CookieConsent>(COOKIE_CONSENT_EVENT, { detail: consent }),
  );
}
