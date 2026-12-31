import { createHash, randomUUID } from "node:crypto";

import type { Dialect, SqlValue } from "@/lib/db/dialect";
import type { UserRole } from "@/lib/auth/permissions";

export type AuditAction =
  | "role.updated"
  | "node.created"
  | "node.updated"
  | "node.deleted"
  | "cohort.member_added"
  | "cohort.member_removed"
  | "thread.locked"
  | "thread.moved"
  | "thread.deleted"
  | "forum.staff_announce"
  | "forum.notification_created"
  | "forum.notification_read"
  | "forum.report_created"
  | "forum.report_resolved"
  | "forum.report_dismissed"
  | "forum.thread_locked"
  | "forum.reply_hidden"
  | "forum.reply_restored"
  | "auth.login"
  | "auth.login_failed_burst"
  | "identity.linked"
  | "identity.unlinked"
  | "identity.email_changed"
  | "session.created"
  | "session.revoked"
  | "session.revoked_all"
  | "session.expired_pruned"
  | "account.erased"
  | "link.challenge_created"
  | "link.challenge_completed"
  | "link.challenge_expired"
  | "email.challenge_requested"
  | "email.challenge_verified"
  | "email.challenge_rejected"
  | "user.banned"
  | "user.unbanned"
  | "user.reputation_penalized"
  | "forum.category_created"
  | "forum.category_updated"
  | "forum.category_deleted"
  | "forum.prefix_created"
  | "forum.prefix_updated"
  | "forum.prefix_deleted";

export type AuditTargetType =
  | "user"
  | "node"
  | "cohort"
  | "thread"
  | "identity"
  | "session"
  | "challenge"
  | "email_challenge"
  | "account"
  | "forum_notification"
  | "forum_report"
  | "forum_category"
  | "forum_prefix";

export type AuditMetadataValue =
  | string
  | number
  | boolean
  | null
  | AuditMetadataValue[]
  | { [key: string]: AuditMetadataValue };

export type AuditMetadata = { [key: string]: AuditMetadataValue };

export interface AuditEntry {
  id: string;
  action: AuditAction;
  actorId: string;
  actorRole: UserRole;
  targetType: AuditTargetType;
  targetId: string;
  summary: string;
  createdAt: string;
  metadata?: AuditMetadata;
  requestId?: string | null;
  ipHash?: string | null;
}

export interface AuditEvent {
  id: string;
  action: AuditAction;
  actorId: string;
  actorRole: UserRole | null;
  targetType: AuditTargetType;
  targetId: string;
  metadata: AuditMetadata;
  requestId: string | null;
  ipHash: string | null;
  createdAt: string;
}

export interface AuditEventInput {
  action: AuditAction;
  actorId: string;
  actorRole?: UserRole | null;
  targetType: AuditTargetType;
  targetId: string;
  metadata?: unknown;
  requestId?: string | null;
  ipHash?: string | null;
  id?: string;
  createdAt?: string;
}

export interface AuditSink {
  write(event: AuditEvent): Promise<void>;
}

export interface AuditListFilter {
  actorId?: string | null;
  targetType?: AuditTargetType | string | null;
  targetId?: string | null;
  action?: AuditAction | string | null;
  threadSlug?: string | null;
  from?: string | null;
  to?: string | null;
  limit?: number;
  offset?: number;
}

export interface AuditReader {
  list(filter?: AuditListFilter): Promise<AuditEvent[]>;
}

export interface AuditStore extends AuditSink {
  list(filter?: AuditListFilter): Promise<AuditEvent[]>;
}

const AUDIT_BUFFER_LIMIT = 200;
const MEMORY_SINK_LIMIT = 500;
const MAX_STRING_LENGTH = 500;
const MAX_DEPTH = 4;
const MAX_ENTRIES = 100;

const EMAIL_PATTERN = /[^\s@,;:]+@[^\s@,;:]+\.[^\s@,;:]{2,}/g;
const JWT_PATTERN =
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const BEARER_PATTERN = /\bbearer\s+[^\s]+/gi;
const LONG_TOKEN_PATTERN = /^[A-Za-z0-9_~+/=-]{32,}$/;
const HEX_HASH_PATTERN = /^[a-f0-9]{32,}$/i;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const memoryAuditLog: AuditEntry[] = [];

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isSensitiveKey(key: string): boolean {
  const normalized = normalizeKey(key);

  if (
    /(password|passwd|pwd|secret|cookie|authorization|bearer|apikey|credential|privatekey)/.test(
      normalized,
    )
  ) {
    return true;
  }

  return normalized.includes("token") && !normalized.includes("hash");
}

function hashEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const digest = createHash("sha256").update(normalized).digest("hex");
  return `sha256:${digest}`;
}

function sanitizeEmailText(value: string): string {
  return value.replace(EMAIL_PATTERN, (email) => hashEmail(email));
}

function looksLikeLongToken(key: string, value: string): boolean {
  if (!LONG_TOKEN_PATTERN.test(value)) return false;
  if (UUID_PATTERN.test(value) || HEX_HASH_PATTERN.test(value)) return false;

  return !/(id|uuid|hash|subject|handle|username|slug|request)/.test(
    normalizeKey(key),
  );
}

function sanitizeString(key: string, value: string): string {
  const normalizedKey = normalizeKey(key);

  if (isSensitiveKey(normalizedKey)) return "[redacted]";

  let sanitized = value
    .replace(JWT_PATTERN, "[redacted]")
    .replace(BEARER_PATTERN, "Bearer [redacted]");

  sanitized = sanitizeEmailText(sanitized);

  if (looksLikeLongToken(normalizedKey, sanitized)) return "[redacted]";
  if (sanitized.length > MAX_STRING_LENGTH) {
    return sanitized.slice(0, MAX_STRING_LENGTH);
  }

  return sanitized;
}

function sanitizeValue(
  key: string,
  value: unknown,
  depth: number,
): AuditMetadataValue {
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return sanitizeString(key, value);

  if (depth >= MAX_DEPTH) return "[truncated]";

  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_ENTRIES)
      .map((item) => sanitizeValue(key, item, depth + 1));
  }

  if (typeof value === "object") {
    const result: AuditMetadata = {};
    const entries = Object.entries(value as Record<string, unknown>);

    for (const [childKey, childValue] of entries.slice(0, MAX_ENTRIES)) {
      result[childKey] = sanitizeValue(childKey, childValue, depth + 1);
    }

    return result;
  }

  return null;
}

export function sanitizeAuditMetadata(input: unknown): AuditMetadata {
  if (input === null || typeof input !== "object") return {};

  if (Array.isArray(input)) {
    return Object.fromEntries(
      input
        .slice(0, MAX_ENTRIES)
        .map((item, index) => [String(index), sanitizeValue("item", item, 0)]),
    );
  }

  return sanitizeValue(
    "",
    input as Record<string, unknown>,
    0,
  ) as AuditMetadata;
}

export function createAuditEvent(input: AuditEventInput): AuditEvent {
  return {
    id: input.id ?? `aud-${randomUUID()}`,
    action: input.action,
    actorId: input.actorId,
    actorRole: input.actorRole ?? null,
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: sanitizeAuditMetadata(input.metadata ?? {}),
    requestId: input.requestId ?? null,
    ipHash: input.ipHash ?? null,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

export function createMemoryAuditSink(limit = MEMORY_SINK_LIMIT) {
  const entries: AuditEvent[] = [];
  const safeLimit = Math.max(1, Math.floor(limit));

  return {
    async write(event: AuditEvent): Promise<void> {
      entries.unshift(event);
      if (entries.length > safeLimit) entries.length = safeLimit;
    },
    list(requested = 50): readonly AuditEvent[] {
      const size = Math.max(
        1,
        Math.min(Math.floor(requested), entries.length, safeLimit),
      );
      return entries.slice(0, size);
    },
    clear(): void {
      entries.length = 0;
    },
  };
}

export type MemoryAuditSink = ReturnType<typeof createMemoryAuditSink>;

function safeLimit(value: number | undefined): number {
  const parsed = Number(value ?? 50);
  if (!Number.isFinite(parsed)) return 50;
  return Math.min(200, Math.max(1, Math.trunc(parsed)));
}

function safeOffset(value: number | undefined): number {
  const parsed = Number(value ?? 0);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.trunc(parsed));
}

function mapAuditRow(row: Record<string, unknown>): AuditEvent {
  let metadata: AuditMetadata = {};
  const rawMetadata = row.metadata;

  if (typeof rawMetadata === "string") {
    try {
      metadata = sanitizeAuditMetadata(JSON.parse(rawMetadata));
    } catch {
      metadata = {};
    }
  } else if (rawMetadata !== null && rawMetadata !== undefined) {
    metadata = sanitizeAuditMetadata(rawMetadata);
  }

  return {
    id: String(row.id),
    action: row.action as AuditAction,
    actorId: String(row.actor_id),
    actorRole: row.actor_role == null ? null : (row.actor_role as UserRole),
    targetType: row.target_type as AuditTargetType,
    targetId: String(row.target_id),
    metadata,
    requestId: row.request_id == null ? null : String(row.request_id),
    ipHash: row.ip_hash == null ? null : String(row.ip_hash),
    createdAt: new Date(row.created_at as string | Date).toISOString(),
  };
}

export function createPostgresAuditReader(dialect: Dialect): AuditReader {
  return {
    async list(filter = {}) {
      const where: string[] = [];
      const params: SqlValue[] = [];

      if (filter.actorId) {
        params.push(filter.actorId);
        where.push(`actor_id = $${params.length}`);
      }
      if (filter.targetType) {
        params.push(filter.targetType);
        where.push(`target_type = $${params.length}`);
      }
      if (filter.targetId) {
        params.push(filter.targetId);
        where.push(`target_id = $${params.length}`);
      }
      if (filter.action) {
        params.push(filter.action);
        where.push(`action = $${params.length}`);
      }
      if (filter.threadSlug) {
        params.push(filter.threadSlug);
        where.push(`metadata->>'threadSlug' = $${params.length}`);
      }
      if (filter.from) {
        params.push(filter.from);
        where.push(`created_at >= $${params.length}`);
      }
      if (filter.to) {
        params.push(filter.to);
        where.push(`created_at <= $${params.length}`);
      }

      const limit = safeLimit(filter.limit);
      const offset = safeOffset(filter.offset);
      params.push(limit, offset);

      const sql = `select id, action, actor_id, actor_role, target_type, target_id, metadata, request_id, ip_hash, created_at
        from audit_events
        ${where.length > 0 ? `where ${where.join(" and ")}` : ""}
        order by created_at desc, id desc
        limit $${params.length - 1} offset $${params.length}`;

      const { rows } = await dialect.query(sql, params);
      return rows.map(mapAuditRow);
    },
  };
}

export function createMemoryAuditReader(sink: MemoryAuditSink): AuditReader {
  return {
    async list(filter = {}) {
      const rows = [...sink.list(Number.MAX_SAFE_INTEGER)] as AuditEvent[];
      const filtered = rows.filter((event) => {
        if (filter.actorId && event.actorId !== filter.actorId) return false;
        if (filter.targetType && event.targetType !== filter.targetType) {
          return false;
        }
        if (filter.targetId && event.targetId !== filter.targetId) return false;
        if (filter.action && event.action !== filter.action) return false;
        if (
          filter.threadSlug &&
          event.metadata?.threadSlug !== filter.threadSlug
        ) {
          return false;
        }
        if (filter.from && event.createdAt < filter.from) return false;
        if (filter.to && event.createdAt > filter.to) return false;
        return true;
      });

      const offset = safeOffset(filter.offset);
      return filtered.slice(offset, offset + safeLimit(filter.limit));
    },
  };
}

export function createMemoryAuditStore(limit = MEMORY_SINK_LIMIT): AuditStore {
  const sink = createMemoryAuditSink(limit);
  return {
    write: sink.write,
    list: createMemoryAuditReader(sink).list,
  };
}

export function createPostgresAuditStore(dialect: Dialect): AuditStore {
  return {
    write: createPostgresAuditSink(dialect).write,
    list: createPostgresAuditReader(dialect).list,
  };
}

const memoryFallbackSink = createMemoryAuditSink();
const memoryFallback: AuditStore = {
  write: memoryFallbackSink.write,
  list: createMemoryAuditReader(memoryFallbackSink).list,
};

let cachedAuditStore: AuditStore | null = null;
let auditStorePromise: Promise<AuditStore> | null = null;

function databaseConfigured(): boolean {
  return Boolean(process.env.COMMUNITY_DATABASE_URL?.trim());
}

export function getAuditSink(): AuditStore {
  return cachedAuditStore ?? memoryFallback;
}

export async function getAuditStore(): Promise<AuditStore> {
  if (cachedAuditStore) return cachedAuditStore;

  auditStorePromise ??= (async () => {
    if (!databaseConfigured()) {
      cachedAuditStore = memoryFallback;
      return memoryFallback;
    }

    try {
      const { getPostgresDialect } = await import("@/lib/db/postgres");
      const dialect = await getPostgresDialect();
      const store = createPostgresAuditStore(dialect);
      cachedAuditStore = store;
      return store;
    } catch {
      cachedAuditStore = memoryFallback;
      return memoryFallback;
    }
  })();

  return auditStorePromise;
}

export function resetAuditStoreForTests(): void {
  cachedAuditStore = null;
  auditStorePromise = null;
  memoryFallbackSink.clear();
}

export async function recordAudit(
  input: AuditEventInput,
  sink?: AuditSink,
): Promise<AuditEvent> {
  const target = sink ?? (await getAuditStore());
  const event = createAuditEvent(input);
  await target.write(event);
  return event;
}

export async function recordAuditSafely(
  input: AuditEventInput,
  sink?: AuditSink,
): Promise<AuditEvent | null> {
  try {
    return await recordAudit(input, sink);
  } catch {
    return null;
  }
}

export function createPostgresAuditSink(dialect: Dialect): AuditSink {
  return {
    async write(event) {
      await dialect.query(
        `insert into audit_events
          (id, action, actor_id, actor_role, target_type, target_id, metadata, request_id, ip_hash, created_at)
         values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)`,
        [
          event.id,
          event.action,
          event.actorId,
          event.actorRole,
          event.targetType,
          event.targetId,
          JSON.stringify(event.metadata ?? {}),
          event.requestId,
          event.ipHash,
          new Date(event.createdAt),
        ],
      );
    },
  };
}

export function appendAuditEntry(
  entry: Omit<AuditEntry, "id" | "createdAt">,
): AuditEntry {
  const record: AuditEntry = {
    action: entry.action,
    actorId: entry.actorId,
    actorRole: entry.actorRole,
    targetType: entry.targetType,
    targetId: entry.targetId,
    summary: entry.summary,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    ...(entry.metadata
      ? { metadata: sanitizeAuditMetadata(entry.metadata) }
      : {}),
    ...(entry.requestId !== undefined ? { requestId: entry.requestId } : {}),
    ...(entry.ipHash !== undefined ? { ipHash: entry.ipHash } : {}),
  };

  memoryAuditLog.unshift(record);
  if (memoryAuditLog.length > AUDIT_BUFFER_LIMIT) {
    memoryAuditLog.length = AUDIT_BUFFER_LIMIT;
  }

  return record;
}

export function listAuditEntries(limit = 50): readonly AuditEntry[] {
  const safeLimit = Math.max(1, Math.min(limit, AUDIT_BUFFER_LIMIT));
  return memoryAuditLog.slice(0, safeLimit);
}

export function clearAuditEntriesForTests(): void {
  memoryAuditLog.length = 0;
}

export function clearAuditEventsForTests(): void {
  resetAuditStoreForTests();
}
