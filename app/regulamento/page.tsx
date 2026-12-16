/**
 * Regulamento — renderiza `docs/legal/REGULAMENTO.md`.
 * O texto vive num único sítio (Markdown); esta rota não o duplica.
 */

import type { Metadata } from "next";

import LegalPage, { legalMetadata } from "@/components/legal/LegalPage";

const KEY = "regulamento";

export const revalidate = 86400;

export const metadata: Metadata = legalMetadata(KEY);

export default function Page() {
  return <LegalPage documentKey={KEY} />;
}
