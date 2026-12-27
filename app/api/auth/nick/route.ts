/**
 * BitRaiz — definir ou alterar o nick publico do utilizador.
 *
 * PATCH aceita `{ nick: string | null }` e grava no perfil do utilizador
 * autenticado. O nick e unico: nao pode colidir com o de outra conta.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { authEnabled, currentUser, getAuthStore } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorized() {
  return NextResponse.json(
    { error: "sem-sessao", message: "Inicia sessão para definir o teu nick." },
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

  if (user.nick) {
    return NextResponse.json(
      {
        error: "bloqueado",
        message: "O nick já está definido e não pode ser alterado.",
      },
      { status: 409 },
    );
  }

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
  const nick = payload.nick;

  if (nick !== null && nick !== undefined && typeof nick !== "string") {
    return NextResponse.json(
      { error: "invalido", message: "O nick deve ser texto." },
      { status: 400 },
    );
  }

  const nickValue = nick ? nick.trim() : null;

  if (nickValue && nickValue.length < 3) {
    return NextResponse.json(
      {
        error: "invalido",
        message: "O nick precisa de pelo menos 3 caracteres.",
      },
      { status: 400 },
    );
  }

  if (nickValue && nickValue.length > 30) {
    return NextResponse.json(
      {
        error: "invalido",
        message: "O nick pode ter no máximo 30 caracteres.",
      },
      { status: 400 },
    );
  }

  if (nickValue && !/^[a-z0-9_-]+$/i.test(nickValue)) {
    return NextResponse.json(
      {
        error: "invalido",
        message: "O nick só pode conter letras, números, traços e underline.",
      },
      { status: 400 },
    );
  }

  try {
    const authStore = await getAuthStore();
    const gravado = await authStore.updateNick(user.id, nickValue);

    return NextResponse.json({ nick: gravado });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Não foi possível gravar o nick.";
    if (message.includes("já está em uso")) {
      return NextResponse.json({ error: "ocupado", message }, { status: 409 });
    }
    return NextResponse.json({ error: "erro", message }, { status: 500 });
  }
}
