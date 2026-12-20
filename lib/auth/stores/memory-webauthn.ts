import type {
  RecoveryCode,
  RecoveryCodeConsumption,
  RecoveryCodeInput,
  WebauthnChallenge,
  WebauthnChallengeInput,
  WebauthnCredential,
  WebauthnCredentialInput,
  WebauthnStore,
} from "@/lib/auth/webauthn";

type StoredCredential = WebauthnCredentialInput & {
  id: string;
  createdAt: string;
  lastUsedAt?: string;
};

type StoredChallenge = WebauthnChallengeInput & {
  id: string;
  createdAt: string;
  usedAt?: string;
};

type StoredRecoveryCode = RecoveryCodeInput & {
  id: string;
  userId: string;
  createdAt: string;
  usedAt?: string;
};

function publicCredential(row: StoredCredential): WebauthnCredential {
  return {
    id: row.id,
    userId: row.userId,
    credentialId: row.credentialId,
    publicKeyB64: row.publicKeyB64,
    signCount: row.signCount,
    transports: row.transports,
    aaguid: row.aaguid ?? undefined,
    nickname: row.nickname ?? undefined,
    backedUp: row.backedUp ?? false,
    createdAt: row.createdAt,
    lastUsedAt: row.lastUsedAt,
  };
}

function publicChallenge(row: StoredChallenge): WebauthnChallenge {
  return {
    id: row.id,
    userId: row.userId,
    purpose: row.purpose,
    challengeHash: row.challengeHash,
    expiresAt: row.expiresAt,
    usedAt: row.usedAt,
    createdAt: row.createdAt,
  };
}

function publicRecoveryCode(row: StoredRecoveryCode): RecoveryCode {
  return {
    id: row.id,
    userId: row.userId,
    codeHash: row.codeHash,
    usedAt: row.usedAt,
    createdAt: row.createdAt,
  };
}

export class MemoryWebauthnStore implements WebauthnStore {
  readonly kind = "memory:webauthn";

  private readonly credentials = new Map<string, StoredCredential>();
  private readonly challenges = new Map<string, StoredChallenge>();
  private readonly recoveryCodes = new Map<string, StoredRecoveryCode>();

  async createChallenge(
    input: WebauthnChallengeInput,
  ): Promise<WebauthnChallenge> {
    const now = new Date().toISOString();
    const row: StoredChallenge = {
      ...input,
      id: input.id,
      createdAt: now,
    };
    this.challenges.set(input.id, row);
    return publicChallenge(row);
  }

  async findChallengeByHash(
    challengeHash: string,
  ): Promise<WebauthnChallenge | null> {
    const row = [...this.challenges.values()].find(
      (c) => c.challengeHash === challengeHash,
    );
    return row ? publicChallenge(row) : null;
  }

  async consumeChallenge(id: string): Promise<void> {
    const row = this.challenges.get(id);
    if (row) row.usedAt = new Date().toISOString();
  }

  async createCredential(
    input: WebauthnCredentialInput,
  ): Promise<WebauthnCredential> {
    const now = new Date().toISOString();
    const row: StoredCredential = {
      ...input,
      id: input.id,
      createdAt: now,
    };
    this.credentials.set(input.id, row);
    return publicCredential(row);
  }

  async findCredentialByCredentialId(
    credentialId: string,
  ): Promise<WebauthnCredential | null> {
    const row = [...this.credentials.values()].find(
      (c) => c.credentialId === credentialId,
    );
    return row ? publicCredential(row) : null;
  }

  async listCredentialsForUser(userId: string): Promise<WebauthnCredential[]> {
    return [...this.credentials.values()]
      .filter((c) => c.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(publicCredential);
  }

  async deleteCredential(id: string, userId: string): Promise<void> {
    const row = this.credentials.get(id);
    if (row && row.userId === userId) this.credentials.delete(id);
  }

  async updateCredentialUsage(id: string, signCount: number): Promise<void> {
    const row = this.credentials.get(id);
    if (row) {
      row.signCount = signCount;
      row.lastUsedAt = new Date().toISOString();
    }
  }

  async createRecoveryCodes(
    userId: string,
    codes: RecoveryCodeInput[],
  ): Promise<RecoveryCode[]> {
    const now = new Date().toISOString();
    const created: RecoveryCode[] = [];

    for (const code of codes) {
      const row: StoredRecoveryCode = {
        ...code,
        id: code.id,
        userId,
        createdAt: now,
      };
      this.recoveryCodes.set(code.id, row);
      created.push(publicRecoveryCode(row));
    }

    return created;
  }

  async findUnusedRecoveryCodes(userId: string): Promise<RecoveryCode[]> {
    return [...this.recoveryCodes.values()]
      .filter((c) => c.userId === userId && !c.usedAt)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(publicRecoveryCode);
  }

  async consumeRecoveryCode(
    codeHash: string,
  ): Promise<RecoveryCodeConsumption> {
    const row = [...this.recoveryCodes.values()].find(
      (c) => c.codeHash === codeHash && !c.usedAt,
    );

    if (!row) return { ok: false, reason: "not_found" };

    row.usedAt = new Date().toISOString();

    const remaining = [...this.recoveryCodes.values()].filter(
      (c) => c.userId === row.userId && !c.usedAt,
    ).length;

    return { ok: true, userId: row.userId, remaining };
  }

  async deleteRecoveryCodes(userId: string): Promise<number> {
    let removed = 0;
    for (const [id, row] of this.recoveryCodes) {
      if (row.userId === userId) {
        this.recoveryCodes.delete(id);
        removed += 1;
      }
    }
    return removed;
  }

  /** Remove desafios WebAuthn expirados. Devolve quantos apagou. */
  async pruneExpiredChallenges(): Promise<number> {
    const now = Date.now();
    let removed = 0;
    for (const [id, row] of this.challenges) {
      if (Date.parse(row.expiresAt) <= now) {
        this.challenges.delete(id);
        removed += 1;
      }
    }
    return removed;
  }

  /** Remove códigos de recuperação já consumidos. Devolve quantos apagou. */
  async pruneUsedRecoveryCodes(): Promise<number> {
    let removed = 0;
    for (const [id, row] of this.recoveryCodes) {
      if (row.usedAt) {
        this.recoveryCodes.delete(id);
        removed += 1;
      }
    }
    return removed;
  }
}
