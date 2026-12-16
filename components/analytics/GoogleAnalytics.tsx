"use client";

import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";
import {
  COOKIE_CONSENT_EVENT,
  COOKIE_CONSENT_STORAGE_KEY,
  parseCookieConsent,
} from "@/lib/cookieConsent";
import { LEGACY_STORAGE_KEYS } from "@/lib/site";

/** Formato oficial de Measurement ID do GA4 / Google Tag (evita injeção no script). */
const MEASUREMENT_ID_PATTERN = /^(G|GT|AW|DC)-[A-Z0-9]+$/i;

function isValidMeasurementId(value: string | undefined): value is string {
  return typeof value === "string" && MEASUREMENT_ID_PATTERN.test(value.trim());
}

function subscribeToConsent(callback: () => void) {
  const handleChange = () => callback();
  window.addEventListener("storage", handleChange);
  window.addEventListener(COOKIE_CONSENT_EVENT, handleChange);
  return () => {
    window.removeEventListener("storage", handleChange);
    window.removeEventListener(COOKIE_CONSENT_EVENT, handleChange);
  };
}

function getConsentSnapshot() {
  // A chave antiga conta: uma decisão já tomada não se repete.
  return (
    window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) ??
    window.localStorage.getItem(LEGACY_STORAGE_KEYS.cookieConsent) ??
    ""
  );
}

function getServerConsentSnapshot() {
  return "";
}

function clearGaCookies(measurementId: string) {
  const suffix = measurementId.replace(/^G-/i, "");
  const cookieNames = ["_ga", `_ga_${suffix}`, "_gid", "_gat"];
  const hostname = window.location.hostname;
  const domainParts = hostname.split(".");
  const rootDomain =
    domainParts.length >= 2 ? `.${domainParts.slice(-2).join(".")}` : "";

  for (const name of cookieNames) {
    document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
    if (rootDomain) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${rootDomain}; SameSite=Lax`;
    }
  }
}

type Props = {
  measurementId?: string;
};

export default function GoogleAnalytics({
  measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
}: Props) {
  const validId = isValidMeasurementId(measurementId)
    ? measurementId.trim()
    : null;

  const consentRaw = useSyncExternalStore(
    subscribeToConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const enabled = Boolean(parseCookieConsent(consentRaw)?.analytics);

  useEffect(() => {
    if (!validId) return;

    const disableFlag = `ga-disable-${validId}`;
    (window as unknown as Record<string, boolean>)[disableFlag] = !enabled;

    if (!enabled) {
      clearGaCookies(validId);
    }
  }, [enabled, validId]);

  if (!validId || !enabled) return null;

  const serializedId = JSON.stringify(validId);

  return (
    <>
      <Script
        id="google-analytics-loader"
        src={`https://googletagmanager.com{encodeURIComponent(validId)}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics-config" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('consent', 'default', {
            analytics_storage: 'granted',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
          });
          gtag('js', new Date());
          gtag('config', ${serializedId}, {
            anonymize_ip: true,
            allow_google_signals: false,
            allow_ad_personalization_signals: false
          });
        `}
      </Script>
    </>
  );
}
