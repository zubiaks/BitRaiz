/**
 * BitRaiz — Registo de auditoria para ações administrativas e de moderação.
 *
 * Mantém um buffer em memória para desenvolvimento/testes e um contrato
 * tipado pronto para persistência em Postgres nas próximas iterações.
 */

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
  | "forum.staff_announce";

export type AuditEntry = {
  id: string;
  action: AuditAction;
  actorId: string;
  actorRole: UserRole;
  targetType: "user" | "node" | "cohort" | "thread";
  targetId: string;
  summary: string;
  createdAt: string;
};

const AUDIT_BUFFER_LIMIT = 200;
const memoryAuditLog: AuditEntry[] = [];

export function appendAuditEntry(
  entry: Omit<AuditEntry, "id" | "createdAt">,
): AuditEntry {
  const record: AuditEntry = {
    ...entry,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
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
