import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { reauthRequiredResponse } from "@/lib/auth/step-up-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  request: NextRequest,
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
      { error: "sem-sessao", message: "Inicia sessão para continuar." },
      { status: 401 },
    );
  }

  const { id } = await params;

  try {
    const identityStore = await getIdentityStore();
    const session = await requireRecentSession(request, identityStore);
    if (!session) return reauthRequiredResponse();

    const result = await identityStore.deleteIdentity(id, user.id);

    if (result.ok) {
      return NextResponse.json({ unlinked: true, identityId: id });
    }

    if (result.reason === "last_method") {
      return NextResponse.json(
        { error: "ultimo_metodo", message: "É o último método de entrada." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { error: "nao_encontrada", message: "Identidade não encontrada." },
      { status: 404 },
    );
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Não foi possível desassociar." },
      { status: 500 },
    );
  }
}
