/**
 * BitRaiz — Ponte entre AuthUser (sessão) e o motor RBAC do fórum.
 */

import {
  hasPermission,
  type Permission,
  type PermissionSubject,
} from "@/lib/auth/permissions";
import {
  toPermissionSubject,
  type SessionUserLike,
} from "@/lib/auth/session-subject";

export function subjectFromAuthUser(
  user: SessionUserLike | null | undefined,
): PermissionSubject {
  return toPermissionSubject(user);
}

export function userCan(
  user: SessionUserLike | null | undefined,
  permission: Permission,
): boolean {
  return hasPermission(toPermissionSubject(user), permission);
}
