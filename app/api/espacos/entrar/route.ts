/**
 * BitRaiz — usar um convite.
 *
 * `POST` e não `GET`: um convite num link de e-mail acaba num `GET` de
 * qualquer scanner de correio, e um convite gasto por um scanner é um convite
 * perdido. A página `/espacos/entrar` mostra o código e pede confirmação.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getSpaceStore, spacesEnabled } from "@/lib/spaces";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.origin;

  const user = await currentUser();
  if (!user) {
    return NextResponse.redirect(
      new URL("/entrar?voltar=/espacos", origin),
      303,
    );
  }

  if (!spacesEnabled()) {
    return NextResponse.redirect(
      new URL("/espacos?erro=indisponivel", origin),
      303,
    );
  }

  const form = await request.formData();
  const code = String(form.get("codigo") ?? "").trim();
  if (!code) {
    return NextResponse.redirect(
      new URL("/espacos/entrar?erro=vazio", origin),
      303,
    );
  }

  const store = await getSpaceStore();
  const result = await store.redeemInvite(user.id, code);

  if (!result) {
    return NextResponse.redirect(
      new URL("/espacos/entrar?erro=invalido", origin),
      303,
    );
  }

  return NextResponse.redirect(
    new URL(`/espacos/${result.space.slug}`, origin),
    303,
  );
}
