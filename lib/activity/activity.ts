/**
 * BitRaiz — Atividade e menções.
 *
 * Responsabilidade: tipos e interface de armazenamento para a caixa de
 * atividade/menções (@handle). Mantém a camada de dados separada da API e da
 * UI, como tudo o resto no projeto.
 *
 * A tabela `activity_mentions` guarda uma linha por menção elegível,
 * filtrada no servidor (mutes, ocultas, área). A chave única
 * (target_user_id, source_type, source_id) garante upsert idempotente.
 */

export type ActivitySourceType =
  "mention" | "reply_mention" | "thread_activity";

export type ActivityActor = {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
};

export type ActivityMention = {
  id: string;
  targetUserId: string;
  sourceType: ActivitySourceType;
  sourceId: string;
  area: string;
  threadSlug: string;
  threadTitle: string;
  replyId: string | null;
  anchor: string | null;
  actor: ActivityActor;
  excerpt: string;
  editedAt: string | null;
  createdAt: string;
  readAt: string | null;
};

export type ActivityMentionsSuppressed = {
  mutedThreads: number;
  hiddenReplies: number;
};

export type ActivityMentionsResult = {
  items: ActivityMention[];
  nextCursor: string | null;
  unreadCount: number;
  suppressed: ActivityMentionsSuppressed;
};

export type ListActivityMentionsQuery = {
  userId: string;
  unreadOnly?: boolean;
  area?: string;
  limit?: number;
  cursor?: string;
  mutedThreadSlugs?: string[];
  hiddenReplyIds?: string[];
};

export type CreateActivityMentionInput = {
  targetUserId: string;
  sourceType: ActivitySourceType;
  sourceId: string;
  area: string;
  threadSlug: string;
  threadTitle: string;
  replyId?: string | null;
  anchor?: string | null;
  actor: ActivityActor;
  excerpt: string;
  editedAt?: string | null;
};

export interface ActivityMentionsStore {
  createMention(
    input: CreateActivityMentionInput,
  ): Promise<
    { ok: true; mention: ActivityMention } | { ok: false; error: string }
  >;
  listActivityMentions(
    query: ListActivityMentionsQuery,
  ): Promise<ActivityMentionsResult>;
  markMentionRead(
    mentionId: string,
    userId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  markAllMentionsRead(userId: string, before?: string): Promise<number>;
  dismissMention(
    mentionId: string,
    userId: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  unreadCount(userId: string): Promise<number>;
  deleteMentionsForUser(userId: string): Promise<number>;
}
