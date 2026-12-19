import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { getPostgresDialect } from "@/lib/db/postgres";
import { PostgresIdentityStore } from "@/lib/auth/stores/postgres-identity";

const RUN =
  Boolean(process.env.RUN_POSTGRES_CONCURRENCY_TEST) &&
  Boolean(process.env.COMMUNITY_DATABASE_URL);

describe.skipIf(!RUN)(
  "PostgresIdentityStore.deleteIdentity concorrência",
  () => {
    it("serializa dois unlinks paralelos com 2 identidades", async () => {
      const db = await getPostgresDialect();
      const store = new PostgresIdentityStore(db);
      const suffix = randomUUID().slice(0, 8);
      const userId = randomUUID();
      const email = `conc-${suffix}@example.com`;

      try {
        await db.query(
          `insert into users (id, handle, display_name, email, provider, provider_id, created_at)
         values ($1, $2, $3, $4, null, null, $5)`,
          [
            userId,
            `conc-${suffix}`,
            "Concorrência",
            email,
            new Date().toISOString(),
          ],
        );

        const id1 = await store.createIdentity(
          userId,
          "github",
          `conc-1-${suffix}`,
          email,
        );
        const id2 = await store.createIdentity(
          userId,
          "github",
          `conc-2-${suffix}`,
          email,
        );

        const results = await Promise.all([
          store.deleteIdentity(id1.id, userId),
          store.deleteIdentity(id2.id, userId),
        ]);

        expect(results.filter((result) => result.ok)).toHaveLength(1);
        expect(
          results.some(
            (result) => !result.ok && result.reason === "last_method",
          ),
        ).toBe(true);

        const remaining = await store.listIdentitiesForUser(userId);
        expect(remaining).toHaveLength(1);
      } finally {
        await db
          .query(`delete from audit_events where actor_id = $1`, [userId])
          .catch(() => undefined);
        await db
          .query(`delete from auth_identities where user_id = $1`, [userId])
          .catch(() => undefined);
        await db
          .query(`delete from users where id = $1`, [userId])
          .catch(() => undefined);
        await db.close();
      }
    });
  },
);
