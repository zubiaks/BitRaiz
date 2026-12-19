/**
 * BitRaiz — concluir a ligação de uma identidade via desafio.
 *
 * POST /api/auth/link/complete
 * Corpo: { challengeId, token } (o token pode também vir da cookie
 * `bitraiz_desafio_token` se não estiver no corpo).
 *
 * Chama `completeLink`: valida o desafio (existir, não expirado, não
 * consumido), cria/reutiliza a identidade e marca o desafio como consumido.
 * Um desafio inválido, expirado ou já usado → 409.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { completeLink } from "@/lib/auth/resolve";
import { hashSessionToken } from "@/lib/auth/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHALLENGE_COOKIE = "bitraiz_desafio_token";

export async function POST(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "indisponivel", message: "Autenticação não configurada." },
      { status: 503 },
    );
  }

  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      {
        error: "sem-sessao",
        message: "Inicia sessão para concluir a ligação.",
      },
      { status: 401 },
    );
  }

  let body: { challengeId?: string; token?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const challengeId = String(body.challengeId ?? "").trim();
  const token =
    body.token?.trim() || (await cookies()).get(CHALLENGE_COOKIE)?.value || "";

  if (!challengeId || !token) {
    return NextResponse.json(
      { error: "invalido", message: "challengeId e token são obrigatórios." },
      { status: 400 },
    );
  }

  try {
    const identityStore = await getIdentityStore();
    const resolution = await completeLink(identityStore, {
      challengeId,
      tokenHash: hashSessionToken(token),
    });

    switch (resolution.kind) {
      case "linked":
        return NextResponse.json({ linked: true, userId: resolution.userId });

      case "conflict":
        return NextResponse.json(
          {
            error: "conflito",
            message: "Este desafio não pode ser concluído.",
          },
          { status: 409 },
        );

      case "signed_in":
      case "challenge_required":
        return NextResponse.json(
          { error: "invalido", message: "Desafio não concluído." },
          { status: 409 },
        );
    }
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Falha ao concluir a ligação." },
      { status: 500 },
    );
  }
}
