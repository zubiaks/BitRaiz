/**
 * BitRaiz — favoritos de quem tem sessão.
 *
 * GET    devolve os favoritos da conta.
 * POST   aceita `{ items: SavedItem[] }` e devolve `{ added, total }`.
 *        É a importação do browser para a conta: copia pares `(kind, slug)`,
 *        nunca apaga nada, e é idempotente — carregar duas vezes não duplica.
 * DELETE remove um favorito, por `?kind=&slug=`.
 *
 * Sem sessão responde 401 e o cliente continua a usar o localStorage. Esta
 * rota nunca é a única via: quem não entra tem a mesma funcionalidade.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser, getFavouriteStore } from "@/lib/auth";
import { normaliseItem, type SavedItem } from "@/lib/personal/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ITEMS = 500;

function unauthorised() {
  return NextResponse.json(
    { error: "sem-sessao" },
    { status: 401, headers: { "cache-control": "no-store" } },
  );
}

export async function GET() {
  const user = await currentUser();
  if (!user) return unauthorised();

  const store = await getFavouriteStore();
  const items = await store.list(user.id);

  return NextResponse.json(
    { items },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user) return unauthorised();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "json-invalido" }, { status: 400 });
  }

  const raw = (body as { items?: unknown })?.items;
  if (!Array.isArray(raw)) {
    return NextResponse.json({ error: "sem-itens" }, { status: 400 });
  }

  const items = raw
    .slice(0, MAX_ITEMS)
    .map(normaliseItem)
    .filter((item): item is SavedItem => item !== null);

  const store = await getFavouriteStore();
  const added = await store.merge(user.id, items);
  const total = (await store.list(user.id)).length;

  return NextResponse.json({ added, total });
}

export async function DELETE(request: NextRequest) {
  const user = await currentUser();
  if (!user) return unauthorised();

  const url = new URL(request.url);
  const item = normaliseItem({
    kind: url.searchParams.get("kind"),
    slug: url.searchParams.get("slug"),
    savedAt: new Date().toISOString(),
  });

  if (!item) {
    return NextResponse.json({ error: "invalido" }, { status: 400 });
  }

  const store = await getFavouriteStore();
  await store.remove(user.id, item.kind, item.slug);

  return NextResponse.json({ ok: true });
}
