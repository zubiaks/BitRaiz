/**
 * BitRaiz — Converte o utilizador da sessão num PermissionSubject (RBAC).
 *
 * Mantém a resolução de papel (incl. ADMIN_GITHUB_LOGINS) centralizada
 * no servidor para uso em /api/forum, /api/admin e Server Components.
 */

import {
  isUserRole,
  resolveRoleFromEnv,
  type PermissionSubject,
  type UserRole,
} from "./permissions";

export type SessionUserLike = {
  id: string;
  login?: string | null;
  username?: string | null;
  handle?: string | null;
  role?: unknown;
  cohortIds?: readonly string[];
  moderatedNodeIds?: readonly string[];
};

export const GUEST_SUBJECT: PermissionSubject = {
  id: "guest",
  role: "guest",
  cohortIds: [],
  moderatedNodeIds: [],
};

export function toPermissionSubject(
  user: SessionUserLike | null | undefined,
): PermissionSubject {
  if (!user || !user.id) {
    return GUEST_SUBJECT;
  }

  const baseRole: UserRole = isUserRole(user.role) ? user.role : "member";
  const resolvedRole = resolveRoleFromEnv(
    user.login ?? user.username ?? user.handle,
    baseRole,
  );

  return {
    id: user.id,
    role: resolvedRole,
    cohortIds: user.cohortIds ?? [],
    moderatedNodeIds: user.moderatedNodeIds ?? [],
  };
}
