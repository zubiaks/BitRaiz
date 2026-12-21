/**
 * BitRaiz
 *
 * Implementação em memória de `ForumReadsStore` para testes sem servidor de
 * base de dados. Indexa leituras por `${userId}::${threadSlug}` e aplica
 * `GREATEST` cronológico para nunca retroceder o ponteiro.
 */

import type { ForumReadsStore, ThreadReadRecord } from "@/lib/forum/reads";

export function createMemoryThreadReadsStore(): ForumReadsStore {
  const reads = new Map<string, ThreadReadRecord>();

  return {
    async markThreadRead(input) {
      const k = `${input.userId}::${input.threadSlug}`;
      const existing = reads.get(k);
      if (existing && existing.lastReadAt >= input.lastReadAt) {
        return existing;
      }
      const record: ThreadReadRecord = {
        userId: input.userId,
        threadSlug: input.threadSlug,
        lastReadAt: input.lastReadAt,
      };
      reads.set(k, record);
      return record;
    },

    async listThreadReadsForUser(userId, threadSlugs) {
      const out: Record<string, string> = {};
      const prefix = `${userId}::`;
      for (const [k, record] of reads) {
        if (!k.startsWith(prefix)) continue;
        const slug = k.slice(prefix.length);
        if (threadSlugs && !threadSlugs.includes(slug)) continue;
        out[slug] = record.lastReadAt;
      }
      return out;
    },

    async deleteThreadReadsForUser(userId) {
      let deleted = 0;
      const prefix = `${userId}::`;
      for (const k of reads.keys()) {
        if (k.startsWith(prefix)) {
          reads.delete(k);
          deleted += 1;
        }
      }
      return deleted;
    },
  };
}
