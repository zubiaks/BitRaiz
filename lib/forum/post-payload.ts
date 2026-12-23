import { hasPermission, type PermissionSubject } from "@/lib/auth/permissions";
import {
  FORUM_CATEGORIES,
  FORUM_LIMITS,
  type ForumCategory,
} from "@/lib/forum/types";

export const POST_VIBES = [
  "chat",
  "find",
  "tip",
  "challenge",
  "retro",
] as const;

export type PostVibe = (typeof POST_VIBES)[number];

export type ValidatedForumPostInput = {
  title: string;
  body: string;
  category: ForumCategory;
  nodeId?: string;
  vibe: PostVibe;
  tags: string[];
  pinned: boolean;
  locked: boolean;
  announceInStaff: boolean;
  mediaKeys: string[];
};

export type ForumPostValidationResult =
  | { ok: true; data: ValidatedForumPostInput }
  | { ok: false; status: number; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeVibe(value: unknown): PostVibe {
  if (
    typeof value === "string" &&
    (POST_VIBES as readonly string[]).includes(value)
  ) {
    return value as PostVibe;
  }
  return "chat";
}

function normalizeCategory(value: unknown): ForumCategory {
  if (
    typeof value === "string" &&
    (FORUM_CATEGORIES as readonly string[]).includes(value)
  ) {
    return value as ForumCategory;
  }
  return "ajuda";
}

function normalizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<string>();

  for (const item of value) {
    if (typeof item !== "string") continue;
    const cleaned = item
      .trim()
      .toLowerCase()
      .slice(0, FORUM_LIMITS.tagMaxLength);
    if (!cleaned) continue;
    unique.add(cleaned);
    if (unique.size >= FORUM_LIMITS.tagsMax) break;
  }

  return [...unique];
}

export function validateForumPostPayload(
  rawBody: unknown,
  subject: PermissionSubject | null | undefined,
): ForumPostValidationResult {
  if (!subject || !hasPermission(subject, "forum:post")) {
    return {
      ok: false,
      status: 403,
      error: "Sem permissão para criar posts.",
    };
  }

  if (!isRecord(rawBody)) {
    return {
      ok: false,
      status: 400,
      error: "Corpo do pedido inválido.",
    };
  }

  const title = typeof rawBody.title === "string" ? rawBody.title.trim() : "";
  const body = typeof rawBody.body === "string" ? rawBody.body.trim() : "";

  if (
    title.length < FORUM_LIMITS.titleMin ||
    title.length > FORUM_LIMITS.titleMax
  ) {
    return {
      ok: false,
      status: 400,
      error: `O título deve ter entre ${FORUM_LIMITS.titleMin} e ${FORUM_LIMITS.titleMax} caracteres.`,
    };
  }

  if (
    body.length < FORUM_LIMITS.bodyMin ||
    body.length > FORUM_LIMITS.bodyMax
  ) {
    return {
      ok: false,
      status: 400,
      error: `O conteúdo deve ter entre ${FORUM_LIMITS.bodyMin} e ${FORUM_LIMITS.bodyMax} caracteres.`,
    };
  }

  const rawNodeId =
    typeof rawBody.nodeId === "string" ? rawBody.nodeId.trim() : "";
  const nodeId = rawNodeId ? rawNodeId.slice(0, 80) : undefined;

  const canModerate =
    hasPermission(subject, "forum:moderate") ||
    hasPermission(subject, "forum:moderate_all");
  const canStaffAnnounce =
    subject.role === "admin" && hasPermission(subject, "admin:view_audit");

  const requestedPin = rawBody.pinned === true;
  const requestedLock = rawBody.locked === true;
  const requestedAnnounce = rawBody.announceInStaff === true;

  if ((requestedPin || requestedLock) && !canModerate) {
    return {
      ok: false,
      status: 403,
      error: "Apenas moderação ou administração podem fixar ou bloquear posts.",
    };
  }

  if (requestedAnnounce && !canStaffAnnounce) {
    return {
      ok: false,
      status: 403,
      error: "Apenas administração pode registar anúncios em staff.",
    };
  }

  const rawMediaKeys = rawBody.mediaKeys;
  const mediaKeys: string[] = Array.isArray(rawMediaKeys)
    ? rawMediaKeys.filter((k): k is string => typeof k === "string")
    : [];

  return {
    ok: true,
    data: {
      title,
      body,
      category: normalizeCategory(rawBody.category),
      ...(nodeId ? { nodeId } : {}),
      vibe: normalizeVibe(rawBody.vibe),
      tags: normalizeTags(rawBody.tags),
      pinned: canModerate ? requestedPin : false,
      locked: canModerate ? requestedLock : false,
      announceInStaff: canStaffAnnounce ? requestedAnnounce : false,
      mediaKeys,
    },
  };
}
