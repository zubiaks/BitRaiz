/**
 * BitRaiz — Atividade e menções: armazenamento em memória.
 *
 * Usado quando `COMMUNITY_DATABASE_URL` não está definida. Segue o mesmo
 * padrão de `lib/forum/notifications-memory.ts`: estado em memória,
 * helpers de normalização e `resetActivityMentionsStoreForTests` para
 * isolamento dos testes.
 *
 * A filtragem de mutes e respostas ocultas é feita aqui (servidor), nunca
 * no cliente: `mutedThreadSlugs` e `hiddenReplyIds` chegam da query e
 * excluem itens antes da paginação, para não vazar contagens nem títulos.
 */

import type {
  ActivityMention,
  ActivityMentionsStore,
} from "@/lib/activity/activity";

let mentions: ActivityMention[] = [];

function newId(): string {
  return `act-${crypto.randomUUID()}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function encodeCursor(createdAt: string, id: string): string {
  return Buffer.from(JSON.stringify({ createdAt, id })).toString("base64url");
}

function decodeCursor(cursor: string): { createdAt: string; id: string } {
  return JSON.parse(Buffer.from(cursor, "base64url").toString()) as {
    createdAt: string;
    id: string;
  };
}

function toMention(row: ActivityMention): ActivityMention {
  return {
    id: row.id,
    targetUserId: row.targetUserId,
    sourceType: row.sourceType,
    sourceId: row.sourceId,
    area: row.area,
    threadSlug: row.threadSlug,
    threadTitle: row.threadTitle,
    replyId: row.replyId,
    anchor: row.anchor,
    actor: {
      id: row.actor.id,
      handle: row.actor.handle,
      displayName: row.actor.displayName,
      avatarUrl: row.actor.avatarUrl,
    },
    excerpt: row.excerpt,
    editedAt: row.editedAt,
    createdAt: row.createdAt,
    readAt: row.readAt,
  };
}

export function createActivityMentionsStore(): ActivityMentionsStore {
  return {
    async createMention(input) {
      const existing = mentions.find(
        (m) =>
          m.targetUserId === input.targetUserId &&
          m.sourceType === input.sourceType &&
          m.sourceId === input.sourceId,
      );

      const now = nowIso();
      const mention: ActivityMention = {
        id: existing?.id ?? newId(),
        targetUserId: input.targetUserId,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        area: input.area,
        threadSlug: input.threadSlug,
        threadTitle: input.threadTitle,
        replyId: input.replyId ?? null,
        anchor: input.anchor ?? null,
        actor: {
          id: input.actor.id,
          handle: input.actor.handle,
          displayName: input.actor.displayName,
          avatarUrl: input.actor.avatarUrl,
        },
        excerpt: input.excerpt,
        editedAt: input.editedAt ?? null,
        createdAt: existing?.createdAt ?? now,
        readAt: existing?.readAt ?? null,
      };

      if (existing) {
        mentions = mentions.map((m) =>
          m.id === mention.id ? { ...m, ...mention, id: m.id } : m,
        );
      } else {
        mentions.unshift(mention);
      }

      return { ok: true, mention: toMention(mention) };
    },

    async listActivityMentions(query) {
      const muted = new Set(query.mutedThreadSlugs ?? []);
      const hidden = new Set(query.hiddenReplyIds ?? []);

      let rows = mentions.filter((m) => m.targetUserId === query.userId);

      // Filtro de mutes (servidor): tópicos silenciado pelo utilizador.
      if (muted.size > 0) {
        rows = rows.filter((m) => !muted.has(m.threadSlug));
      }

      // Filtro de respostas ocultas/removidas (servidor).
      if (hidden.size > 0) {
        rows = rows.filter((m) => {
          if (m.sourceType === "reply_mention" && m.replyId) {
            return !hidden.has(m.replyId);
          }
          return true;
        });
      }

      if (query.unreadOnly) {
        rows = rows.filter((m) => m.readAt == null);
      }

      if (query.area) {
        rows = rows.filter((m) => m.area === query.area);
      }

      // Ordena por createdAt desc, depois id desc (determinístico).
      rows.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          b.id.localeCompare(a.id),
      );

      const total = rows.length;
      const unreadCount = rows.filter((m) => m.readAt == null).length;

      // Contagens suprimidas (servidor): informativas, sem vazar títulos.
      const suppressedMutedThreads = mentions.filter(
        (m) => m.targetUserId === query.userId && muted.has(m.threadSlug),
      ).length;
      const suppressedHiddenReplies = mentions.filter(
        (m) =>
          m.targetUserId === query.userId &&
          m.sourceType === "reply_mention" &&
          m.replyId != null &&
          hidden.has(m.replyId),
      ).length;

      // Cursor de paginação: base64url(JSON.stringify({ createdAt, id })).
      let startIndex = 0;
      if (query.cursor) {
        try {
          const { createdAt, id } = decodeCursor(query.cursor);
          startIndex = rows.findIndex(
            (m) => m.createdAt === createdAt && m.id === id,
          );
          if (startIndex === -1) startIndex = 0;
          else startIndex += 1;
        } catch {
          startIndex = 0;
        }
      }

      const limit = Math.max(1, Math.min(50, Number(query.limit ?? 20)));
      const page = rows.slice(startIndex, startIndex + limit);

      let nextCursor: string | null = null;
      const last = page[page.length - 1];
      if (last && startIndex + page.length < total) {
        nextCursor = encodeCursor(last.createdAt, last.id);
      }

      return {
        items: page.map(toMention),
        nextCursor,
        unreadCount,
        suppressed: {
          mutedThreads: suppressedMutedThreads,
          hiddenReplies: suppressedHiddenReplies,
        },
      };
    },

    async markMentionRead(mentionId, userId) {
      const index = mentions.findIndex(
        (m) => m.id === mentionId && m.targetUserId === userId,
      );
      if (index === -1) {
        return { ok: false, error: "Menção não encontrada." };
      }
      if (mentions[index].readAt != null) {
        return { ok: true };
      }
      mentions[index] = {
        ...mentions[index],
        readAt: nowIso(),
      };
      return { ok: true };
    },

    async markAllMentionsRead(userId, before) {
      let count = 0;
      const beforeDate = before ? new Date(before).getTime() : Infinity;
      for (const m of mentions) {
        if (
          m.targetUserId === userId &&
          m.readAt == null &&
          new Date(m.createdAt).getTime() <= beforeDate
        ) {
          m.readAt = nowIso();
          count += 1;
        }
      }
      return count;
    },

    async dismissMention(mentionId, userId) {
      const index = mentions.findIndex(
        (m) => m.id === mentionId && m.targetUserId === userId,
      );
      if (index === -1) {
        return { ok: false, error: "Menção não encontrada." };
      }
      mentions.splice(index, 1);
      return { ok: true };
    },

    async unreadCount(userId) {
      return mentions.filter(
        (m) => m.targetUserId === userId && m.readAt == null,
      ).length;
    },

    async deleteMentionsForUser(userId) {
      const before = mentions.length;
      mentions = mentions.filter((m) => m.targetUserId !== userId);
      return before - mentions.length;
    },
  };
}

export function resetActivityMentionsStoreForTests(): void {
  mentions = [];
}
