/**
 * BitRaiz — revogar um convite de um espaço (apenas admin ou gestor).
 *
 * DELETE /api/espacos/[slug]/convites/[code]
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getSpaceStore } from "@/lib/spaces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; code: string }> },
) {
  const { slug, code } = await params;
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "sem-sessao" }, { status: 401 });
  }

  const store = await getSpaceStore();
  const spaceId = await store.spaceIdBySlug(slug);
  if (!spaceId) {
    return NextResponse.json({ error: "nao-encontrado" }, { status: 404 });
  }

  const ok = await store.revokeInvite(user.id, spaceId, code);

  if (!ok) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
