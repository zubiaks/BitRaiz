import { getForumNotifications } from "@/lib/forum";

const MENTION_REGEX = /(?:^|[\s(>])@([a-zA-Z0-9_-]{2,32})/g;
const MAX_MENTIONS_PER_REPLY = 5;

export function extractMentionHandles(
  body: string,
  limit = MAX_MENTIONS_PER_REPLY,
): string[] {
  const seen = new Set<string>();
  const handles: string[] = [];

  for (const match of body.matchAll(MENTION_REGEX)) {
    const normalized = match[1]?.toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    handles.push(normalized);
    if (handles.length >= limit) break;
  }

  return handles;
}

export type ResolveUserIdsByHandle = (
  handles: string[],
) => Promise<Map<string, string>>;

export interface DispatchReplyNotificationsInput {
  threadSlug: string;
  replyId: string;
  actorUserId: string;
  threadAuthorUserId: string;
  body: string;
  resolveUserIdsByHandle: ResolveUserIdsByHandle;
}

export async function dispatchReplyNotifications(
  input: DispatchReplyNotificationsInput,
): Promise<{ replyNotified: boolean; mentionsNotified: number }> {
  const store = await getForumNotifications();
  const notifiedUsers = new Set<string>([input.actorUserId]);
  let replyNotified = false;
  let mentionsNotified = 0;

  const [prefs, isMuted] = await Promise.all([
    store.getNotificationPreferences(input.actorUserId),
    store.isThreadMuted(input.actorUserId, input.threadSlug),
  ]);

  // O ator nunca recebe notificação do próprio tópico se o tiver silenciado.
  const shouldNotifyThreadAuthor =
    input.threadAuthorUserId &&
    input.threadAuthorUserId !== input.actorUserId &&
    !notifiedUsers.has(input.threadAuthorUserId) &&
    prefs.notifyReplies &&
    !isMuted;

  if (shouldNotifyThreadAuthor) {
    const result = await store.createNotification({
      userId: input.threadAuthorUserId,
      actorUserId: input.actorUserId,
      threadSlug: input.threadSlug,
      replyId: input.replyId,
      kind: "reply",
    });
    if (result.ok) {
      notifiedUsers.add(input.threadAuthorUserId);
      replyNotified = true;
    }
  }

  const handles = extractMentionHandles(input.body);

  if (handles.length > 0 && prefs.notifyMentions) {
    const resolved = await input.resolveUserIdsByHandle(handles);
    for (const handle of handles) {
      const targetUserId = resolved.get(handle);
      if (!targetUserId || notifiedUsers.has(targetUserId)) continue;

      const targetMuted = await store.isThreadMuted(
        targetUserId,
        input.threadSlug,
      );
      if (targetMuted) continue;

      const result = await store.createNotification({
        userId: targetUserId,
        actorUserId: input.actorUserId,
        threadSlug: input.threadSlug,
        replyId: input.replyId,
        kind: "mention",
      });
      if (result.ok) {
        notifiedUsers.add(targetUserId);
        mentionsNotified += 1;
      }
    }
  }

  return { replyNotified, mentionsNotified };
}
