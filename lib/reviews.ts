/**
 * BitRaiz
 *
 * Módulo: Reviews (/reviews).
 *
 * Responsabilidade:
 * - Ler análises editoriais de content/reviews;
 * - Validar o frontmatter (incluindo veredito, pontuação, prós/contras);
 * - Disponibilizar análises ao App Router.
 *
 * Utilizado por:
 * - app/reviews/page.tsx
 * - app/reviews/[...slug]/page.tsx
 *
 * Regras:
 * - Uma análise por ficheiro Markdown;
 * - IDs publicados não devem ser alterados;
 * - Slugs únicos dentro da área "review";
 * - Uma análise publicada requer veredito, pontuação e pelo menos um
 *   "pro" ou um "con".
 */

import "server-only";

import path from "node:path";

import { createEditorialLoader, type ReviewEntry } from "@/lib/editorial";

const REVIEWS_ROOT = path.join(process.cwd(), "content", "reviews");

const { getAll: getReviews, getBySlug: getReview } =
  createEditorialLoader<ReviewEntry>(REVIEWS_ROOT, "review");

export type { ReviewEntry };

export { getReviews, getReview };
