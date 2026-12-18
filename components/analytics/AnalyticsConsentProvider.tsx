"use client";

import CookieConsentBanner from "@/components/cookies/CookieConsentBanner";
import GoogleAnalytics from "./GoogleAnalytics";

type Props = {
  policyHref?: string;
  measurementId?: string;
};

export default function AnalyticsConsentProvider({
  policyHref = "/politica-de-cookies",
  measurementId,
}: Props) {
  return (
    <>
      <GoogleAnalytics measurementId={measurementId} />
      <CookieConsentBanner
        policyHref={policyHref}
        showFloatingTrigger={false}
      />
    </>
  );
}
