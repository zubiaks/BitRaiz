/**
 * BitRaiz — remove uma passkey (WebAuthn) do utilizador autenticado.
 *
 * DELETE /api/auth/passkeys/[id]
 *
 * Exige sessão recente (step-up) e guarda o último método: se esta for a
 * única identidade de entrada, devolve 409. Emite `identity.unlinked`.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { authEnabled, currentUser, getIdentityStore } from "@/lib/auth";
import { requireRecentSession } from "@/lib/auth/current-session";
import { reauthRequiredResponse } from "@/lib/auth/step-up-response";
import { recordAuditSafely } from "@/lib/admin/audit";
import { clientIp } from "@/lib/auth/email-auth";
import { hashSecret } from "@/lib/auth/email-challenges";
import { getWebauthnStore } from "@/lib/auth/webauthn-store";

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

    // Verifica se é o último método de entrada.
    const identities = await identityStore.listIdentitiesForUser(user.id);
    if (identities.length <= 1) {
      return NextResponse.json(
        { error: "ultimo_metodo", message: "É o último método de entrada." },
        { status: 409 },
      );
    }

    // Encontra a credencial WebAuthn pelo id.
    const webauthnStore = await getWebauthnStore();
    const credentials = await webauthnStore.listCredentialsForUser(user.id);
    const credential = credentials.find((c) => c.id === id);

    if (!credential) {
      return NextResponse.json(
        { error: "nao_encontrada", message: "Passkey não encontrada." },
        { status: 404 },
      );
    }

    // Remove a credencial WebAuthn.
    await webauthnStore.deleteCredential(id, user.id);

    // Remove a identidade canónica (provider: passkey).
    const identityByProvider = await identityStore.findIdentityByProvider(
      "passkey",
      credential.credentialId,
    );
    if (identityByProvider) {
      const result = await identityStore.deleteIdentity(
        identityByProvider.id,
        user.id,
      );
      if (!result.ok && result.reason === "last_method") {
        return NextResponse.json(
          { error: "ultimo_metodo", message: "É o último método de entrada." },
          { status: 409 },
        );
      }
    }

    const ipHash = hashSecret(clientIp(request));
    await recordAuditSafely({
      action: "identity.unlinked",
      actorId: user.id,
      targetType: "identity",
      targetId: credential.id,
      metadata: { provider: "passkey", credentialId: credential.credentialId },
      ipHash,
    });

    return NextResponse.json({ unlinked: true, identityId: credential.id });
  } catch {
    return NextResponse.json(
      { error: "erro", message: "Não foi possível remover a passkey." },
      { status: 500 },
    );
  }
}
