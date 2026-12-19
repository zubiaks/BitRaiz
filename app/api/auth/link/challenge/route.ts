/**
 * BitRaiz — iniciar a ligação de uma identidade a uma sessão ativa.
 *
 * POST /api/auth/link/challenge
 * Corpo: { provider, providerSubject, email? }
 *
 * Resolve com a máquina de estados. Se a identidade já pertencer a outro
 * utilizador → 409. Se nova e a sessão for do mesmo utilizador → liga-se
 * diretamente (200). Se nova e for de outro utilizador (mesmo email) → cria
 * desafio, devolve 200 com challengeId e põe o token numa cookie httpOnly.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { resolveAuthOrLink } from "@/lib/auth/resolve";
import { AUTH_PROVIDERS, type AuthProvider } from "@/lib/auth/types";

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
        message: "Inicia sessão para ligar uma identidade.",
      },
      { status: 401 },
    );
  }

  let body: {
    provider?: string;
    providerSubject?: string;
    email?: string | null;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const provider = String(body.provider ?? "").trim();
  const providerSubject = String(body.providerSubject ?? "").trim();
  const email = body.email ? String(body.email).trim() : null;

  if (!provider || !providerSubject) {
    return NextResponse.json(
      {
        error: "invalido",
        message: "provider e providerSubject são obrigatórios.",
      },
      { status: 400 },
    );
  }

  if (!(AUTH_PROVIDERS as readonly string[]).includes(provider)) {
    return NextResponse.json(
      { error: "invalido", message: "Provedor desconhecido." },
      { status: 400 },
    );
  }

  try {
    const identityStore = await getIdentityStore();
    const resolution = await resolveAuthOrLink(identityStore, {
      provider: provider as AuthProvider,
      providerSubject,
      email,
      currentUserId: user.id,
    });

    switch (resolution.kind) {
      case "conflict":
        return NextResponse.json(
          {
            error: "conflito",
            message: "Esta identidade já pertence a outra conta.",
          },
          { status: 409 },
        );

      case "challenge_required": {
        const response = NextResponse.json({
          challengeId: resolution.challengeId,
          targetEmail: resolution.targetEmail,
        });
        response.cookies.set(CHALLENGE_COOKIE, resolution.challengeToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax" as const,
          path: "/",
          maxAge: 600,
        });
        return response;
      }

      case "signed_in":
      case "linked":
        return NextResponse.json({ linked: true, userId: resolution.userId });
    }
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Falha ao iniciar a ligação." },
      { status: 500 },
    );
  }
}
