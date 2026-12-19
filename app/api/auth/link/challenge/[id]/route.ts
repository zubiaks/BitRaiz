/**
 * BitRaiz — estado de um desafio de ligação, para a página de confirmação.
 *
 * GET /api/auth/link/challenge/[id]
 * Lê o token da cookie `bitraiz_desafio_token` e devolve só dados seguros:
 * o email é mascarado e nunca o token nem o hash.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { hashSessionToken } from "@/lib/auth/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHALLENGE_COOKIE = "bitraiz_desafio_token";

function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at <= 0) return "***";
  const local = email.slice(0, 1);
  const domain = email.slice(at);
  return `${local}***${domain}`;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!authEnabled()) {
    return NextResponse.json(
      { error: "indisponivel", message: "Autenticação não configurada." },
      { status: 503 },
    );
  }

  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "sem-sessao", message: "Inicia sessão para ver o desafio." },
      { status: 401 },
    );
  }

  const { id } = await params;
  const token = (await cookies()).get(CHALLENGE_COOKIE)?.value ?? "";

  if (!token) {
    return NextResponse.json(
      { error: "invalido", message: "Falta o token do desafio." },
      { status: 400 },
    );
  }

  try {
    const identityStore = await getIdentityStore();
    const challenge = await identityStore.findLinkChallenge(
      id,
      hashSessionToken(token),
    );

    if (!challenge) {
      return NextResponse.json(
        { error: "invalido", message: "Desafio inválido ou expirado." },
        { status: 409 },
      );
    }

    if (challenge.consumedAt) {
      return NextResponse.json(
        { error: "ja_consumido", message: "Este desafio já foi usado." },
        { status: 409 },
      );
    }

    const expired = new Date(challenge.expiresAt) <= new Date();
    if (expired) {
      return NextResponse.json(
        { error: "expirado", message: "Este desafio expirou." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      id: challenge.id,
      targetProvider: challenge.targetProvider,
      targetEmail: challenge.targetEmail
        ? maskEmail(challenge.targetEmail)
        : null,
      expiresAt: challenge.expiresAt,
    });
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Não foi possível ler o desafio." },
      { status: 500 },
    );
  }
}
