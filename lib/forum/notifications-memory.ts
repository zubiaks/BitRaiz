/**
 * BitRaiz
 *
 * Responsabilidade: armazenamento em memória de notificações e denúncias
 * do fórum. Usado quando `COMMUNITY_DATABASE_URL` não está definida.
 *
 * Segue o mesmo padrão de `lib/forum/store.ts`: estado em memória, helpers
 * de normalização e um `resetForumNotificationsStoreForTests` para isolamento
 * dos testes.
 */

import type {
  ForumNotification,
  ForumReport,
  ForumNotificationsStore,
  NotificationPreferences,
  ThreadMute,
} from "@/lib/forum/notifications";

let notifications: ForumNotification[] = [];
let reports: ForumReport[] = [];
let preferences: Record<string, NotificationPreferences> = {};
let mutes: ThreadMute[] = [];

function newId(): string {
  return `fnf-${crypto.randomUUID()}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function createMemoryNotificationsStore(): ForumNotificationsStore {
  return {
    async createNotification(input) {
      const notification: ForumNotification = {
        id: newId(),
        userId: input.userId,
        actorUserId: input.actorUserId ?? null,
        threadSlug: input.threadSlug,
        replyId: input.replyId ?? null,
        kind: input.kind,
        readAt: null,
        createdAt: nowIso(),
      };
      notifications.unshift(notification);
      return { ok: true, notification };
    },

    async listNotifications(query) {
      let rows = notifications.filter((n) => n.userId === query.userId);
      if (query.unreadOnly) {
        rows = rows.filter((n) => n.readAt == null);
      }
      rows.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      const total = rows.length;
      const offset = Math.max(0, Number(query.offset ?? 0));
      const limit = Number(query.limit ?? 50);
      const page = rows.slice(offset, offset + limit);
      return { notifications: page, total };
    },

    async markNotificationRead(notificationId, userId) {
      const index = notifications.findIndex(
        (n) => n.id === notificationId && n.userId === userId,
      );
      if (index === -1) {
        return { ok: false, error: "Notificação não encontrada." };
      }
      if (notifications[index].readAt != null) {
        return { ok: true };
      }
      notifications[index] = {
        ...notifications[index],
        readAt: nowIso(),
      };
      return { ok: true };
    },

    async markAllNotificationsRead(userId) {
      let count = 0;
      for (const n of notifications) {
        if (n.userId === userId && n.readAt == null) {
          n.readAt = nowIso();
          count += 1;
        }
      }
      return count;
    },

    async unreadCount(userId) {
      return notifications.filter(
        (n) => n.userId === userId && n.readAt == null,
      ).length;
    },

    async createReport(input) {
      const report: ForumReport = {
        id: newId(),
        threadSlug: input.threadSlug ?? null,
        replyId: input.replyId ?? null,
        reporterUserId: input.reporterUserId ?? null,
        reason: input.reason.trim(),
        status: "open",
        resolvedBy: null,
        resolvedAt: null,
        createdAt: nowIso(),
      };
      reports.unshift(report);
      return { ok: true, report };
    },

    async listReports(status, limit, offset) {
      const rows = reports.filter(
        (r) => status === undefined || r.status === status,
      );
      rows.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      const off = Math.max(0, Number(offset ?? 0));
      const lim = Number(limit ?? 50);
      return rows.slice(off, off + lim);
    },

    async updateReport(reportId, input) {
      const index = reports.findIndex((r) => r.id === reportId);
      if (index === -1) {
        return { ok: false, error: "Denúncia não encontrada." };
      }
      reports[index] = {
        ...reports[index],
        status: input.status,
        resolvedBy: input.resolvedBy ?? null,
        resolvedAt:
          input.status !== "open" ? nowIso() : reports[index].resolvedAt,
      };
      return { ok: true, report: reports[index] };
    },

    async deleteNotificationsForUser(userId) {
      const before = notifications.length;
      notifications = notifications.filter((n) => n.userId !== userId);
      return before - notifications.length;
    },

    async anonymizeReportsForUser(userId) {
      let count = 0;
      for (const r of reports) {
        if (r.reporterUserId === userId) {
          r.reporterUserId = null;
          count += 1;
        }
      }
      return count;
    },

    // ── Preferências de notificação ──
    async getNotificationPreferences(userId) {
      const existing = preferences[userId];
      if (existing) return existing;
      return {
        userId,
        notifyReplies: true,
        notifyMentions: true,
        notifyModeration: true,
        updatedAt: nowIso(),
      };
    },

    async upsertNotificationPreferences(userId, prefs) {
      const existing = preferences[userId] ?? {
        userId,
        notifyReplies: true,
        notifyMentions: true,
        notifyModeration: true,
        updatedAt: nowIso(),
      };
      const updated: NotificationPreferences = {
        ...existing,
        ...(prefs.notifyReplies !== undefined
          ? { notifyReplies: prefs.notifyReplies }
          : {}),
        ...(prefs.notifyMentions !== undefined
          ? { notifyMentions: prefs.notifyMentions }
          : {}),
        ...(prefs.notifyModeration !== undefined
          ? { notifyModeration: prefs.notifyModeration }
          : {}),
        updatedAt: nowIso(),
      };
      preferences[userId] = updated;
      return updated;
    },

    // ── Mute de tópico ──
    async isThreadMuted(userId, threadSlug) {
      return mutes.some(
        (m) => m.userId === userId && m.threadSlug === threadSlug,
      );
    },

    async muteThread(userId, threadSlug) {
      if (await this.isThreadMuted(userId, threadSlug)) return;
      mutes.push({
        userId,
        threadSlug,
        createdAt: nowIso(),
      });
    },

    async unmuteThread(userId, threadSlug) {
      mutes = mutes.filter(
        (m) => !(m.userId === userId && m.threadSlug === threadSlug),
      );
    },

    async listMutedThreads(userId) {
      return mutes
        .filter((m) => m.userId === userId)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
    },
  };
}

export function resetForumNotificationsStoreForTests(): void {
  notifications = [];
  reports = [];
  preferences = {};
  mutes = [];
}
