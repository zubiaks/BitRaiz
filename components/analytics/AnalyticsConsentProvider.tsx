"use client";

import CookieConsentBanner from "@/components/cookies/CookieConsentBanner";
import GoogleAnalytics from "./GoogleAnalytics";

export default function AnalyticsConsentProvider() {
  return (
    <>
      <GoogleAnalytics />
      <CookieConsentBanner policyHref="/politica-de-cookies" />
    </>
  );
}
