/**
 * Política de Cookies — renderiza `docs/legal/POLITICA-DE-COOKIES.md`.
 * O texto vive num único sítio (Markdown); esta rota não o duplica.
 */

import type { Metadata } from "next";

import LegalPage, { legalMetadata } from "@/components/legal/LegalPage";

const KEY = "politica-de-cookies";

export const metadata: Metadata = legalMetadata(KEY);

export default function Page() {
  return <LegalPage documentKey={KEY} />;
}
