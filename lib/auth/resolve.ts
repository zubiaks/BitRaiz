/**
 * BitRaiz
 *
 * Responsabilidade:
 * Máquina de estados que decide o que acontece quando um utilizador se
 * autentica (ou tenta ligar uma nova identidade) num provedor.
 *
 * Estados de saída (LinkResolution):
 * - `signed_in` — identidade já conhecida; abre sessão para esse utilizador.
 * - `linked` — identidade nova ligada ao utilizador (ou ao dono do desafio).
 * - `conflict` — a identidade já pertence a outro utilizador; não há merge silencioso.
 * - `challenge_required` — é preciso confirmar (email ou sessão ativa) antes de ligar.
 *
 * Regras de negócio:
 * 1. Uma identidade (provider + provider_subject) pertence a um só utilizador.
 * 2. Um utilizador pode ter várias identidades ligadas.
 * 3. Não se faz merge de identidades entre utilizadores diferentes sem desafio.
 * 4. O último método de entrada de um utilizador não se remove sem substituto.
 * 5. Sessões são opacas e revogáveis individualmente ou em cascade.
 *
 * Dependências:
 * - lib/auth/identities (tipos, normalizeEmail)
 * - lib/auth/identity-store (contrato)
 *
 * Utilizado por:
 * - app/api/auth/callback/github/route.ts (futuro)
 * - app/api/auth/link/* (futuro)
 */

import { createHash, randomBytes } from "node:crypto";

import type { IdentityStore } from "@/lib/auth/identity-store";
import type {
  CompleteLinkInputs,
  LinkResolution,
  ResolveInputs,
} from "@/lib/auth/identities";
import { EMAIL_PROVIDERS, normalizeEmail } from "@/lib/auth/identities";
import { getEmailChallengeStore } from "@/lib/auth/email-store";
import { MAX_OTP_ATTEMPTS } from "@/lib/auth/email-challenges";

/**
 * Resolve um login ou uma ligação de identidade.
 *
 * Fluxo:
 *   1. Identidade (provider, subject) já existe?
 *      → se sim e há sessão ativa de outro utilizador → conflict
 *      → se sim → signed_in (esse utilizador)
 *   2. Identidade não existe:
 *      a. Há sessão ativa (currentUserId)?
 *         → email já é de outra identidade? → conflict
 *         → senão → cria desafio → challenge_required
 *      b. Não há sessão ativa → novo utilizador + identidade → signed_in
 */
export async function resolveAuthOrLink(
  store: IdentityStore,
  inputs: ResolveInputs,
): Promise<LinkResolution> {
  const { provider, providerSubject, email, currentUserId } = inputs;

  // ── 1. A identidade (provedor + subject) já é conhecida?
  const existing = await store.findIdentityByProvider(
    provider,
    providerSubject,
  );
  if (existing) {
    // Já está ligada a um utilizador. Se quem pediu é outro utilizador, é conflito.
    if (currentUserId && currentUserId !== existing.userId) {
      return { kind: "conflict", reason: "identity_owned_by_other_user" };
    }
    // Caso contrário, entra nessa conta (idempotente: já está ligada).
    return {
      kind: "signed_in",
      userId: existing.userId,
      identityId: existing.id,
    };
  }

  // ── 2. Identidade não existe.
  if (currentUserId) {
    // Há sessão ativa: estamos a ligar uma nova identidade a um utilizador já autenticado.
    if (email) {
      const normalized = normalizeEmail(email);
      const claimed = await store.findIdentityByEmail(normalized);
      if (claimed && claimed.userId !== currentUserId) {
        return { kind: "conflict", reason: "identity_owned_by_other_user" };
      }
    }

    // Cria desafio de associação: exige confirmação antes de ligar.
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutos

    const challenge = await store.createLinkChallenge(
      currentUserId,
      provider,
      null, // target_subject ainda não é conhecido do lado do provedor
      email ?? null,
      tokenHash,
      expiresAt,
    );

    return {
      kind: "challenge_required",
      challengeId: challenge.id,
      targetEmail: email ?? null,
      challengeToken: token,
    };
  }

  // ── 3. Sem sessão ativa e sem identidade.
  //
  // 3a. Bases antigas: o utilizador já existe em `users` (com provider/
  //     provider_id) mas ainda não tem identidade — por exemplo antes do
  //     backfill 0009. Sem este passo, o login criaria uma identidade para um
  //     utilizador novo e a sessão ficaria num conta órfã. Ligar a identidade
  //     à conta existente é idempotente e não faz merge de contas.
  if (inputs.providerId?.trim() && inputs.findUserByProvider) {
    const existing = await inputs.findUserByProvider(
      provider,
      inputs.providerId,
    );
    if (existing) {
      const identity = await store.createIdentity(
        existing.id,
        provider,
        providerSubject,
        email ? normalizeEmail(email) : undefined,
      );
      return {
        kind: "signed_in",
        userId: existing.id,
        identityId: identity.id,
      };
    }
  }

  // 3b. O e-mail já pertence a uma conta sem esta identidade. Não criar
  //     duplicado (os e-mails são únicos em `users`) nem merge silencioso:
  //     quem tem a conta entra com o seu provedor ou confirma a ligação com
  //     sessão ativa (passo 2).
  if (email && inputs.findUserByEmail) {
    const existing = await inputs.findUserByEmail(normalizeEmail(email));
    if (existing) {
      return { kind: "conflict", reason: "identity_owned_by_other_user" };
    }
  }

  // 3c. Primeiro login: cria utilizador + identidade.
  const crypto = await import("node:crypto");
  const userId = crypto.randomUUID();
  const identity = await store.createIdentity(
    userId,
    provider,
    providerSubject,
    email ? normalizeEmail(email) : undefined,
  );

  return { kind: "signed_in", userId, identityId: identity.id };
}

/**
 * Conclui um desafio de associação. Chamado depois de o utilizador confirmar
 * o email ou a sessão ativa.
 *
 * Fluxo:
 *   1. Desafio existe, não expirado, não consumido?
 *      → senão → conflict (challenge_invalid / challenge_expired / challenge_already_consumed)
 *   2. A identidade alvo (provider + subject) já pertence a outro utilizador?
 *      → sim → conflict (identity_owned_by_other_user)
 *   3. Cria (ou reutiliza) a identidade ligada ao userId do desafio.
 *   4. Marca o desafio como consumido.
 *   5. Retorna linked.
 */
export async function completeLink(
  store: IdentityStore,
  inputs: CompleteLinkInputs,
): Promise<LinkResolution> {
  const { challengeId, tokenHash } = inputs;

  // ── 1. Desafio válido?
  const challenge = await store.findLinkChallenge(challengeId, tokenHash);
  if (!challenge) {
    return { kind: "conflict", reason: "challenge_invalid" };
  }

  if (challenge.consumedAt != null) {
    return { kind: "conflict", reason: "challenge_already_consumed" };
  }

  const now = new Date();
  if (challenge.expiresAt && new Date(challenge.expiresAt) <= now) {
    return { kind: "conflict", reason: "challenge_expired" };
  }

  // ── 1b. Para provedores de e-mail, exige verificação de posse via OTP
  //      antes de criar a identidade. Nunca cria identidade com e-mail não verificado.
  if (
    challenge.targetEmail &&
    EMAIL_PROVIDERS.includes(challenge.targetProvider)
  ) {
    const otpCode = inputs.otpCode;
    if (!otpCode || !/^\d{6}$/.test(otpCode)) {
      return { kind: "conflict", reason: "challenge_invalid" };
    }

    const emailStore = await getEmailChallengeStore();
    const verified = await emailStore.verifyOtp(
      challenge.targetEmail,
      otpCode,
      MAX_OTP_ATTEMPTS,
    );
    if (!verified.ok) {
      return { kind: "conflict", reason: "challenge_invalid" };
    }
  }

  // ── 2. A identidade alvo já pertence a outro utilizador?
  if (challenge.targetSubject) {
    const existing = await store.findIdentityByProvider(
      challenge.targetProvider,
      challenge.targetSubject,
    );
    if (existing && existing.userId !== challenge.userId) {
      return { kind: "conflict", reason: "identity_owned_by_other_user" };
    }
  }

  // ── 3. Cria (ou reutiliza) a identidade ligada ao dono do desafio.
  let identityId: string;
  if (challenge.targetSubject) {
    const existing = await store.findIdentityByProvider(
      challenge.targetProvider,
      challenge.targetSubject,
    );
    if (existing) {
      identityId = existing.id;
    } else {
      const created = await store.createIdentity(
        challenge.userId,
        challenge.targetProvider,
        challenge.targetSubject,
        challenge.targetEmail
          ? normalizeEmail(challenge.targetEmail)
          : undefined,
      );
      identityId = created.id;
    }
  } else {
    // Sem subject do provedor: associa pelo email normalizado, se houver.
    const email = challenge.targetEmail
      ? normalizeEmail(challenge.targetEmail)
      : null;
    if (email) {
      const existing = await store.findIdentityByEmail(email);
      if (existing) {
        identityId = existing.id;
      } else {
        const created = await store.createIdentity(
          challenge.userId,
          challenge.targetProvider,
          undefined,
          email,
        );
        identityId = created.id;
      }
    } else {
      const created = await store.createIdentity(
        challenge.userId,
        challenge.targetProvider,
        undefined,
        undefined,
      );
      identityId = created.id;
    }
  }

  // ── 4. Marca como consumido.
  await store.consumeLinkChallenge(challengeId);

  return { kind: "linked", userId: challenge.userId, identityId };
}
