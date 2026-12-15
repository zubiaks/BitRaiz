/**
 * BitRaiz — editar e apagar um material de um espaço.
 *
 * A autorização não está aqui: está no armazenamento, que devolve `null` /
 * `false` a quem não é gestor. Esta rota só traduz isso numa resposta.
 *
 * O `slug` não é editável — muda-lo quebraria links para o material. Só
 * `title`, `body` e `published` o são.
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

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "sem-sessao" }, { status: 401 });
  }

  const { id } = await context.params;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "json-invalido" }, { status: 400 });
  }

  const spaceId = String(body.spaceId ?? "");
  if (!spaceId) {
    return NextResponse.json({ error: "sem-espaco" }, { status: 400 });
  }

  const patch: { title?: string; body?: string; published?: boolean } = {};

  if (body.title !== undefined) {
    const title = String(body.title).trim();
    if (title.length < MIN_TITLE || title.length > MAX_TITLE) {
      return NextResponse.json({ error: "titulo-invalido" }, { status: 400 });
    }
    patch.title = title;
  }

  if (body.body !== undefined) {
    const text = String(body.body).trim();
    if (text.length < MIN_BODY || text.length > MAX_BODY) {
      return NextResponse.json({ error: "texto-invalido" }, { status: 400 });
    }
    patch.body = text;
  }

  if (body.published !== undefined) {
    patch.published = body.published !== false;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "nada-a-atualizar" }, { status: 400 });
  }

  const store = await getSpaceStore();
  const material = await store.updateMaterial(user.id, spaceId, id, patch);

  // `null` = não é gestor ou o material não existe neste espaço. A mesma
  // resposta para os dois, porque distinguir confirmaria a existência.
  if (!material) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({
    id: material.id,
    slug: material.slug,
    title: material.title,
    published: material.published,
    updatedAt: material.updatedAt,
  });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "sem-sessao" }, { status: 401 });
  }

  const { id } = await context.params;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "json-invalido" }, { status: 400 });
  }

  const spaceId = String(body.spaceId ?? "");
  if (!spaceId) {
    return NextResponse.json({ error: "sem-espaco" }, { status: 400 });
  }

  const store = await getSpaceStore();
  const deleted = await store.deleteMaterial(user.id, spaceId, id);

  if (!deleted) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
