/**
 * BitRaiz — publicar um material num espaço.
 *
 * A autorização não está aqui: está no armazenamento, que devolve `null` a
 * quem não é gestor. Esta rota só traduz isso numa resposta. Se a checagem
 * vivesse aqui, a próxima rota que escrevesse materiais teria de a repetir —
 * e um dia não repetia.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getSpaceStore } from "@/lib/spaces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_TITLE = 3;
const MAX_TITLE = 160;
const MIN_BODY = 10;
const MAX_BODY = 200_000;
const MAX_SLUG = 80;
const MAX_SUFFIX_ATTEMPTS = 5;

/**
 * Slug a partir do título: sem acentos, sem maiúsculas, sem espaços.
 * "Resolução do exercício 3" → "resolucao-do-exercicio-3".
 *
 * O leitor escreve texto livre no título — o slug é para o URL, e um URL
 * com acentos ou espaços fica feio (e é codificado em `%20`). Separar os
 * dois é a mesma decisão de `spaces.name` vs `spaces.slug`.
 */
function slugify(text: string): string {
  const base = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG);
  return base.length > 0 ? base : "material";
}

/**
 * O Postgres devolve `code: "23505"` (unique_violation) no erro; o motor de
 * memória devolve uma `Error` com "duplicate key value" no texto. A rota
 * precisa de distinguir "slug colide" de "qualquer outro erro" — o primeiro
 * tenta-se com sufixo, o segundo sobe.
 */
function isDuplicateKeyError(error: unknown): boolean {
  if (error && typeof error === "object") {
    const e = error as { code?: unknown; message?: unknown };
    if (e.code === "23505") return true;
    if (typeof e.message === "string" && /duplicate key/i.test(e.message)) {
      return true;
    }
  }
  return false;
}

export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "sem-sessao" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "json-invalido" }, { status: 400 });
  }

  const spaceId = String(body.spaceId ?? "");
  const title = String(body.title ?? "").trim();
  const text = String(body.body ?? "").trim();
  const published = body.published !== false;

  if (!spaceId) {
    return NextResponse.json({ error: "sem-espaco" }, { status: 400 });
  }
  if (title.length < MIN_TITLE || title.length > MAX_TITLE) {
    return NextResponse.json({ error: "titulo-invalido" }, { status: 400 });
  }
  if (text.length < MIN_BODY || text.length > MAX_BODY) {
    return NextResponse.json({ error: "texto-invalido" }, { status: 400 });
  }

  const store = await getSpaceStore();
  const baseSlug = slugify(title);

  // Se o slug já existir no espaço, o INSERT falha com `duplicate key`.
  // Em vez de devolver 500, tenta com sufixo -2, -3, …, até
  // MAX_SUFFIX_ATTEMPTS. Se todos falharem, 409 (conflito) com mensagem
  // clara — o utilizador pode escolher outro título.
  let material = null;
  for (let attempt = 0; attempt < MAX_SUFFIX_ATTEMPTS; attempt += 1) {
    const slug =
      attempt === 0
        ? baseSlug
        : `${baseSlug}-${attempt + 1}`.slice(0, MAX_SLUG);

    try {
      material = await store.createMaterial(user.id, spaceId, {
        slug,
        title,
        body: text,
        published,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) continue;
      throw error;
    }

    if (material) break;

    // `null` = não é gestor ou o espaço não existe. A mesma resposta para os
    // dois, porque distinguir confirmaria a existência.
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  if (!material) {
    return NextResponse.json({ error: "slug-em-conflito" }, { status: 409 });
  }

  return NextResponse.json({ id: material.id, slug: material.slug });
}
