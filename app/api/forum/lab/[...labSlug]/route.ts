/**
 * BitRaiz
 *
 * GET /api/forum/lab/[...labSlug]
 *
 * "Tópico-Mãe" automático por laboratório: get-or-create com índice único
 * parcial para evitar condições de corrida. Redireciona para o tópico-mãe
 * existente ou cria um novo na categoria labs-wiki e depois redireciona.
 */

import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { userCan } from "@/lib/forum/access";
import { createForumThread } from "@/lib/forum";
import { getPostgresDialect } from "@/lib/db/postgres";
import { getLabs } from "@/lib/labs";

const LAB_SLUG_SEP = "/";

function labSlugFromSegments(segments: readonly string[]): string {
  return segments.join(LAB_SLUG_SEP);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ labSlug: string[] }> },
) {
  const { labSlug: segments } = await params;
  const labSlug = labSlugFromSegments(segments);

  // 1. Validação: o labSlug deve corresponder a um laboratório publicado.
  const labs = await getLabs();
  const lab = labs.find((l) => l.slug.join("/") === labSlug);
  if (!lab) {
    return NextResponse.json(
      { error: "Laboratório não encontrado." },
      { status: 404 },
    );
  }

  // 2. Procura tópico-mãe existente vinculado a este lab.
  const existing = await getThreadByLinkedLabSlug(labSlug);
  if (existing) {
    return NextResponse.redirect(
      new URL(`/forum/t/${existing.shortId}#forum-reply-editor`, request.url),
      302,
    );
  }

  // 3. Requer autenticação para criar o tópico-mãe.
  const user = await currentUser();
  if (!user || !userCan(user, "forum:post")) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para criar o tópico-mãe." },
      { status: 401 },
    );
  }

  // 4. Criação automática (get-or-create com backstop do índice único).
  const labUrl = `/laboratorios/${labSlug}`;
  const title = `[Lab Zero] ${lab.title} — Dúvidas e Discussão`;
  const body =
    `# ${lab.title}\n\n` +
    `Este é o tópico-mãe oficial para dúvidas e discussão do laboratório **[${lab.title}](${labUrl})**.\n\n` +
    `---\n\n` +
    `## Como pedir ajuda\n\n` +
    `1. Descreve o que já tentaste e onde estás bloqueado.\n` +
    `2. Cola o código ou a mensagem de erro relevante (usa blocos de código com backticks).\n` +
    `3. Indica o passo do laboratório em que estás.\n\n` +
    `Qualquer pessoa pode responder. Este tópico permanece aberto como um fio contínuo de apoio — não uses "Marcar como Solução" aqui, pois serve várias dúvidas diferentes ao longo do tempo.\n\n` +
    `---\n\n` +
    `[← Voltar ao laboratório](${labUrl})`;

  const result = await createForumThread({
    title,
    body,
    category: "laboratorios",
    author:
      typeof user.email === "string" && user.email.trim()
        ? user.email.trim()
        : user.id,
    authorId: user.id,
    tags: ["laboratorios", "duda", "discussao"],
    linkedLabSlug: labSlug,
    categoryId: "labs-wiki",
    prefixId: "discussao",
  });

  if (!result.ok) {
    // Condição de corrida: outro pedido criou o tópico-mãe entre a consulta
    // e esta inserção. O índice único parcial garante que só um existe.
    const retry = await getThreadByLinkedLabSlug(labSlug);
    if (retry) {
      return NextResponse.redirect(
        new URL(`/forum/t/${retry.shortId}#forum-reply-editor`, request.url),
        302,
      );
    }
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.redirect(
    new URL(
      `/forum/t/${result.thread.shortId}#forum-reply-editor`,
      request.url,
    ),
    302,
  );
}

/**
 * Consulta direta ao Postgres para encontrar um tópico por linked_lab_slug.
 * Não usa o store em memória (ignorado lá), apenas Postgres.
 */
async function getThreadByLinkedLabSlug(
  labSlug: string,
): Promise<{ shortId: number } | null> {
  const databaseUrl = process.env.COMMUNITY_DATABASE_URL?.trim();
  if (!databaseUrl) return null;

  try {
    const dialect = await getPostgresDialect();
    const { rows } = await dialect.query(
      `select short_id from forum_threads
         where linked_lab_slug = $1
         limit 1`,
      [labSlug],
    );
    const row = rows[0];
    if (!row) return null;
    return { shortId: Number(row.short_id) };
  } catch {
    return null;
  }
}
