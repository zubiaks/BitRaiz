/**
 * BitRaiz — gerir convites de um espaço (apenas admin ou gestor).
 *
 * GET    /api/espacos/[slug]/convites   — lista convites do espaço
 * POST   /api/espacos/[slug]/convites   — cria um convite para o espaço
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getSpaceStore } from "@/lib/spaces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "sem-sessao" }, { status: 401 });
  }

  const store = await getSpaceStore();
  const spaceId = await store.spaceIdBySlug(slug);
  if (!spaceId) {
    return NextResponse.json({ error: "nao-encontrado" }, { status: 404 });
  }

  const invites = await store.listInvites(user.id, spaceId);

  if (invites === null) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({ invites });
}

export async function POST(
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

  const store = await getSpaceStore();
  const spaceId = await store.spaceIdBySlug(slug);
  if (!spaceId) {
    return NextResponse.json({ error: "nao-encontrado" }, { status: 404 });
  }

  const input: {
    role?: "membro" | "gestor";
    maxUses?: number;
    expiresAt?: string | null;
  } = {};
  if (body.role !== undefined) input.role = body.role as "membro" | "gestor";
  if (body.maxUses !== undefined) input.maxUses = Number(body.maxUses);
  if (body.expiresAt !== undefined) input.expiresAt = String(body.expiresAt);

  const invite = await store.createInvite(user.id, spaceId, input);

  if (!invite) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({ invite });
}
