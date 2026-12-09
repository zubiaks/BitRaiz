/**
 * BitRaiz — publicar um material num espaço.
 *
 * A autorização não está aqui: está no armazenamento, que devolve `null` a
 * quem não é gestor. Esta rota só traduz isso numa resposta. Se a checagem
 * vivesse aqui, a próxima rota que escrevesse materiais teria de a repetir — e
 * um dia não repetia.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getSpaceStore } from "@/lib/spaces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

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
  const slug = String(body.slug ?? "").trim();
  const title = String(body.title ?? "").trim();
  const text = String(body.body ?? "").trim();
  const published = body.published !== false;

  if (!spaceId) {
    return NextResponse.json({ error: "sem-espaco" }, { status: 400 });
  }
  if (!SLUG.test(slug) || slug.length > 80) {
    return NextResponse.json({ error: "slug-invalido" }, { status: 400 });
  }
  if (title.length < 3 || title.length > 160) {
    return NextResponse.json({ error: "titulo-invalido" }, { status: 400 });
  }
  if (text.length < 10 || text.length > 200_000) {
    return NextResponse.json({ error: "texto-invalido" }, { status: 400 });
  }

  const store = await getSpaceStore();
  const material = await store.createMaterial(user.id, spaceId, {
    slug,
    title,
    body: text,
    published,
  });

  // `null` é «não és gestor deste espaço» ou «este espaço não existe» — a
  // mesma resposta para os dois, porque distinguir confirmaria a existência.
  if (!material) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({ id: material.id, slug: material.slug });
}
