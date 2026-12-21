/**
 * BitRaiz — Atividade e menções: fachada pública.
 */

import "server-only";

import { getPostgresDialect } from "@/lib/db/postgres";
import { PostgresActivityMentionsStore } from "@/lib/activity/activity-postgres";
import { createActivityMentionsStore } from "@/lib/activity/activity-memory";
import type { ActivityMentionsStore } from "@/lib/activity/activity";

let cachedStorePromise: Promise<ActivityMentionsStore> | null = null;

function getActivityMentionsStore(): Promise<ActivityMentionsStore> {
  if (cachedStorePromise) return cachedStorePromise;

  const databaseUrl = process.env.COMMUNITY_DATABASE_URL?.trim();
  if (!databaseUrl) {
    cachedStorePromise = Promise.resolve(createActivityMentionsStore());
    return cachedStorePromise;
  }

  cachedStorePromise = getPostgresDialect().then(
    (dialect) => new PostgresActivityMentionsStore(dialect),
  );
  return cachedStorePromise;
}

export async function getActivityMentions() {
  return getActivityMentionsStore();
}

export {
  createActivityMentionsStore,
  resetActivityMentionsStoreForTests,
} from "@/lib/activity/activity-memory";
export {
  type ActivityMentionsStore,
  type ActivityMention,
  type ActivityMentionsResult,
  type ListActivityMentionsQuery,
  type CreateActivityMentionInput,
} from "@/lib/activity/activity";
