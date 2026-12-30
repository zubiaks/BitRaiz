/**
 * BitRaiz — atualizar ou apagar um espaço (apenas admin).
 *
 * PATCH /api/espacos/[slug]
 * DELETE /api/espacos/[slug]
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getSpaceStore } from "@/lib/spaces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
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

  const patch: { name?: string; description?: string } = {};
  if (body.name !== undefined) patch.name = String(body.name).trim();
  if (body.description !== undefined)
    patch.description = String(body.description).trim() || undefined;

  const store = await getSpaceStore();
  const space = await store.updateSpace(user.id, slug, patch);

  if (!space) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({ space });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "sem-sessao" }, { status: 401 });
  }

  const store = await getSpaceStore();
  const ok = await store.deleteSpace(user.id, slug);

  if (!ok) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
