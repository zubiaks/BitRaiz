/**
 * BitRaiz — gestão de espaços para administradores.
 *
 * GET   lista todos os espaços (apenas admin).
 * POST  cria um espaço (apenas admin).
 *
 * A autorização de "apenas admin" vive no armazenamento (`isAdmin`), não
 * aqui. A rota só traduz `null` / `false` numa resposta HTTP.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getSpaceStore } from "@/lib/spaces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "sem-sessao" }, { status: 401 });
  }

  const store = await getSpaceStore();
  const spaces = await store.listAllSpaces(user.id);

  return NextResponse.json({ spaces });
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

  const slug = String(body.slug ?? "").trim();
  const name = String(body.name ?? "").trim();
  const description = String(body.description ?? "").trim() || undefined;

  if (!slug || slug.length > 80) {
    return NextResponse.json({ error: "slug-invalido" }, { status: 400 });
  }
  if (!name || name.length > 160) {
    return NextResponse.json({ error: "nome-invalido" }, { status: 400 });
  }

  const store = await getSpaceStore();
  const space = await store.createSpace(user.id, { slug, name, description });

  if (!space) {
    return NextResponse.json({ error: "sem-permissao" }, { status: 403 });
  }

  return NextResponse.json({ space });
}
