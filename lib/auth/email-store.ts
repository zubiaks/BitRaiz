import "server-only";

import type {
  EmailChallengeStore,
  RateLimitStore,
} from "@/lib/auth/email-challenges";

type EmailStores = {
  challenges: EmailChallengeStore;
  rateLimits: RateLimitStore;
};

let storesPromise: Promise<EmailStores> | null = null;

async function getStores(): Promise<EmailStores> {
  const [
    { getPostgresDialect },
    { PostgresEmailChallengeStore },
    { MemoryEmailChallengeStore },
    { PostgresRateLimitStore },
    { MemoryRateLimitStore },
  ] = await Promise.all([
    import("@/lib/db/postgres"),
    import("./stores/postgres-email-challenges"),
    import("./stores/memory-email-challenges"),
    import("./stores/postgres-rate-limit"),
    import("./stores/memory-rate-limit"),
  ]);

  const db = await getPostgresDialect();

  if (db.kind === "postgres") {
    return {
      challenges: new PostgresEmailChallengeStore(db),
      rateLimits: new PostgresRateLimitStore(db),
    };
  }

  return {
    challenges: new MemoryEmailChallengeStore(),
    rateLimits: new MemoryRateLimitStore(),
  };
}

export async function getEmailChallengeStore(): Promise<EmailChallengeStore> {
  storesPromise ??= getStores();
  return (await storesPromise).challenges;
}

export async function getRateLimitStore(): Promise<RateLimitStore> {
  storesPromise ??= getStores();
  return (await storesPromise).rateLimits;
}

export function resetEmailStoresForTests(): void {
  storesPromise = null;
}
