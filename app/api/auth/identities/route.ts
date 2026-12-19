/**
 * BitRaiz — métodos de entrada do utilizador autenticado.
 *
 * GET lista identidades sem expor o sujeito do provedor nem o e-mail: o
 * navegador precisa só do id opaco para poder desassociar uma delas.
 */

import { NextResponse } from "next/server";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";

const PROVIDER_LABEL: Record<string, string> = {
  github: "GitHub",
  magic_link: "Link mágico",
  email_password: "E-mail e senha",
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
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
        message: "Inicia sessão para ver os teus métodos.",
      },
      { status: 401 },
    );
  }

  try {
    const identityStore = await getIdentityStore();
    const identities = await identityStore.listIdentitiesForUser(user.id);

    return NextResponse.json({
      identities: identities.map((identity) => ({
        id: identity.id,
        provider: identity.provider,
        label: PROVIDER_LABEL[identity.provider] ?? identity.provider,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Não foi possível carregar os métodos." },
      { status: 500 },
    );
  }
}
