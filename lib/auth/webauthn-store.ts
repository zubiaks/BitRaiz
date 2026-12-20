import "server-only";

import type {
  WebauthnChallenge,
  WebauthnChallengeInput,
  WebauthnCredential,
  WebauthnCredentialInput,
  WebauthnStore,
  WebauthnVerification,
} from "@/lib/auth/webauthn";
import type {
  RecoveryCode,
  RecoveryCodeConsumption,
  RecoveryCodeInput,
} from "@/lib/auth/webauthn";

let storePromise: Promise<WebauthnStore> | null = null;

async function getStore(): Promise<WebauthnStore> {
  const [
    { getPostgresDialect },
    { PostgresWebauthnStore },
    { MemoryWebauthnStore },
  ] = await Promise.all([
    import("@/lib/db/postgres"),
    import("./stores/postgres-webauthn"),
    import("./stores/memory-webauthn"),
  ]);

  const db = await getPostgresDialect();

  if (db.kind === "postgres") {
    return new PostgresWebauthnStore(db);
  }

  return new MemoryWebauthnStore();
}

export async function getWebauthnStore(): Promise<WebauthnStore> {
  storePromise ??= getStore();
  return storePromise;
}

export function resetWebauthnStoreForTests(): void {
  storePromise = null;
}

export type {
  WebauthnChallenge,
  WebauthnChallengeInput,
  WebauthnCredential,
  WebauthnCredentialInput,
  WebauthnStore,
  WebauthnVerification,
  RecoveryCode,
  RecoveryCodeConsumption,
  RecoveryCodeInput,
};
