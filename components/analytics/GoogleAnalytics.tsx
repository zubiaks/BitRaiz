"use client";

import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";
import {
  COOKIE_CONSENT_EVENT,
  COOKIE_CONSENT_STORAGE_KEY,
  parseCookieConsent,
} from "@/lib/cookieConsent";
import { LEGACY_STORAGE_KEYS } from "@/lib/site";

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

type Props = {
  measurementId?: string;
};

export default function GoogleAnalytics({
  measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
}: Props) {
  const consentRaw = useSyncExternalStore(
    subscribeToConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const enabled = Boolean(parseCookieConsent(consentRaw)?.analytics);

  useEffect(() => {
    if (enabled || !measurementId) return;

    document.cookie = "_ga=; Max-Age=0; Path=/; SameSite=Lax";
    const suffix = measurementId.replace(/^G-/, "");
    document.cookie = `_ga_${suffix}=; Max-Age=0; Path=/; SameSite=Lax`;
  }, [enabled, measurementId]);

  if (!measurementId || !enabled) return null;

  return (
    <>
      <Script
        id="google-analytics-loader"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics-config" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('consent', 'default', {
            analytics_storage: 'granted',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
          });
          gtag('config', '${measurementId}', {
            anonymize_ip: true,
            allow_google_signals: false,
            allow_ad_personalization_signals: false
          });
        `}
      </Script>
    </>
  );
}
