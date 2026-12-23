/**
 * BitRaiz — Página de um tópico do fórum (legacy).
 *
 * Redireciona 301 para a nova rota /forum/t/{shortId}-{slug}.
 */

import { notFound, redirect } from "next/navigation";
import { getForumThread } from "@/lib/forum";

export const dynamic = "force-dynamic";

export default async function ForumThreadPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const thread = await getForumThread(slug);
  if (!thread) notFound();

  const shortId = thread.shortId;
  if (!shortId) {
    // Fallback: render legacy page (no shortId available)
    return <div>Tópico sem ID curto. Contacta a moderação.</div>;
  }

  redirect(`/forum/t/${shortId}-${thread.slug}`);
}
