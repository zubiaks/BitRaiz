/**
 * BitRaiz — definir ou alterar a bio pública do utilizador.
 *
 * PATCH aceita `{ bio: string | null }` e grava no perfil do utilizador
 * autenticado. Máximo de 280 carateres.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { authEnabled, currentUser, getAuthStore } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    { error: "sem-sessao", message: "Inicia sessão para definir a tua bio." },
    { status: 401 },
  );
}

export async function PATCH(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "indisponivel", message: "Autenticação não configurada." },
      { status: 503 },
    );
  }

  const user = await currentUser();
  if (!user) return unauthorized();

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "JSON inválido." },
      { status: 400 },
    );
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const payload = raw as Record<string, unknown>;
  const bio = payload.bio;

  if (bio !== null && bio !== undefined && typeof bio !== "string") {
    return NextResponse.json(
      { error: "invalido", message: "A bio deve ser texto." },
      { status: 400 },
    );
  }

  const bioValue = bio ? bio.trim() : null;

  if (bioValue && bioValue.length > 280) {
    return NextResponse.json(
      {
        error: "invalido",
        message: "A bio pode ter no máximo 280 carateres.",
      },
      { status: 400 },
    );
  }

  try {
    const authStore = await getAuthStore();
    const gravado = await authStore.updateBio(user.id, bioValue);

    return NextResponse.json({ bio: gravado });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Não foi possível gravar a bio.";
    return NextResponse.json({ error: "erro", message }, { status: 500 });
  }
}
