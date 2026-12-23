/**
 * BitRaiz
 *
 * Responsabilidade: tipos e interface de armazenamento para notificações
 * e denúncias do fórum. Mantém a camada de dados separada da camada de API
 * e da UI, como tudo o resto no projeto.
 */

export type NotificationKind = "reply" | "mention" | "moderation" | "solution";

export type ReportStatus = "open" | "resolved" | "dismissed";

export type ForumNotification = {
  id: string;
  userId: string;
  actorUserId: string | null;
  threadSlug: string;
  replyId: string | null;
  kind: NotificationKind;
  readAt: string | null;
  createdAt: string;
};

export type ForumReport = {
  id: string;
  threadSlug: string | null;
  replyId: string | null;
  reporterUserId: string | null;
  reason: string;
  status: ReportStatus;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
};

export type NotificationPreferences = {
  userId: string;
  notifyReplies: boolean;
  notifyMentions: boolean;
  notifyModeration: boolean;
  updatedAt: string;
};

export type ThreadMute = {
  userId: string;
  threadSlug: string;
  createdAt: string;
};

export type ListNotificationsQuery = {
  userId: string;
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
};

export type CreateNotificationInput = {
  userId: string;
  actorUserId: string | null;
  threadSlug: string;
  replyId: string | null;
  kind: NotificationKind;
};

export type CreateReportInput = {
  threadSlug: string | null;
  replyId: string | null;
  reporterUserId: string | null;
  reason: string;
};

export type UpdateReportInput = {
  status: ReportStatus;
  resolvedBy: string | null;
};

export interface ForumNotificationsStore {
  createNotification(
    input: CreateNotificationInput,
  ): Promise<
    { ok: true; notification: ForumNotification } | { ok: false; error: string }
  >;
  listNotifications(
    query: ListNotificationsQuery,
  ): Promise<{ notifications: ForumNotification[]; total: number }>;
  markNotificationRead(
    notificationId: string,
    userId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  markAllNotificationsRead(userId: string): Promise<number>;
  unreadCount(userId: string): Promise<number>;

  createReport(
    input: CreateReportInput,
  ): Promise<{ ok: true; report: ForumReport } | { ok: false; error: string }>;
  listReports(
    status?: ReportStatus,
    limit?: number,
    offset?: number,
  ): Promise<ForumReport[]>;
  updateReport(
    reportId: string,
    input: UpdateReportInput,
  ): Promise<{ ok: true; report: ForumReport } | { ok: false; error: string }>;
  deleteNotificationsForUser(userId: string): Promise<number>;
  anonymizeReportsForUser(userId: string): Promise<number>;

  // ── Preferências de notificação (0016) ──
  getNotificationPreferences(userId: string): Promise<NotificationPreferences>;
  upsertNotificationPreferences(
    userId: string,
    prefs: Partial<{
      notifyReplies: boolean;
      notifyMentions: boolean;
      notifyModeration: boolean;
    }>,
  ): Promise<NotificationPreferences>;

  // ── Mute de tópico (0016) ──
  isThreadMuted(userId: string, threadSlug: string): Promise<boolean>;
  muteThread(userId: string, threadSlug: string): Promise<void>;
  unmuteThread(userId: string, threadSlug: string): Promise<void>;
  listMutedThreads(userId: string): Promise<ThreadMute[]>;
}
