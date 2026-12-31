/**
 * BitRaiz — Papéis globais e permissões (RBAC).
 *
 * Fonte única de verdade para menus (UI) e autorização (API / Server Actions).
 */

export const USER_ROLES = [
  "guest",
  "member",
  "editor",
  "mod",
  "super_mod",
  "admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  guest: "Observador",
  member: "Operador",
  editor: "Editor",
  mod: "NOC Duty (Mod)",
  super_mod: "Super Mod",
  admin: "Root / SysOp",
};

export const USER_ROLE_RANK: Record<UserRole, number> = {
  guest: 0,
  member: 10,
  editor: 20,
  mod: 30,
  super_mod: 40,
  admin: 50,
};

export const USER_ROLE_COLORS: Record<UserRole, string> = {
  guest: "#6b7280",
  member: "#2563eb",
  editor: "#4f46e5",
  mod: "#ea580c",
  super_mod: "#7c3aed",
  admin: "#dc2626",
};

/** Rótulo de cargo usado no fórum (curto, para caber no avatar e no perfil). */
export const ROLE_RANK_LABELS: Record<UserRole, string> = {
  guest: "Observador",
  member: "Membro",
  editor: "Editor",
  mod: "Moderação",
  super_mod: "Super Mod",
  admin: "Admin",
};

const MEMBER_RANK_LABELS = new Set(["membro", "member"]);

const RANK_DISPLAY_LABELS: Record<string, string> = {
  membro: "Membro",
  colaborador: "Colaborador",
  contribuidor: "Contribuidor",
  veterano: "Veterano",
};

/** Rótulo legível para o rank de karma (sem alterar o valor canónico). */
export function resolveDisplayRankLabel(
  role: string | null | undefined,
  storedRank: string | null | undefined,
  karma?: number,
): string | null {
  const rank = resolveDisplayRank(role, storedRank, karma);
  if (!rank) return null;
  return RANK_DISPLAY_LABELS[rank.trim().toLowerCase()] ?? rank;
}

/**
 * Resolve o cargo a mostrar no fórum. Papéis privilegiados mostram o seu
 * papel, mesmo com karma baixo; restantes utilizadores mostram o rank de
 * karma (salvo se tiverem um cargo guardado que não seja o genérico).
 */
export function resolveDisplayRank(
  role: string | null | undefined,
  storedRank: string | null | undefined,
  karma?: number,
): string | null {
  if (role === "admin") return ROLE_RANK_LABELS.admin;
  if (role === "super_mod") return ROLE_RANK_LABELS.super_mod;
  if (role === "mod" || role === "moderator") return ROLE_RANK_LABELS.mod;
  if (role === "editor") return ROLE_RANK_LABELS.editor;

  const hasKarma = typeof karma === "number";
  if (hasKarma) {
    if (
      storedRank &&
      !MEMBER_RANK_LABELS.has(storedRank.trim().toLowerCase())
    ) {
      return storedRank;
    }
    return resolveRankFromKarma(karma);
  }
  if (role === "member") return storedRank ?? "Membro";
  if (role === "guest") return storedRank ?? "Observador";
  return storedRank ?? null;
}

export type Permission =
  | "forum:read_public"
  | "forum:post"
  | "forum:edit_own"
  | "forum:delete_own"
  | "forum:resolve_own"
  | "forum:moderate"
  | "forum:moderate_all"
  | "forum:manage_nodes"
  | "forum:manage_cohorts"
  | "content:edit_editorial"
  | "admin:access"
  | "admin:manage_roles"
  | "admin:view_audit";

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  guest: ["forum:read_public"],
  member: [
    "forum:read_public",
    "forum:post",
    "forum:edit_own",
    "forum:delete_own",
    "forum:resolve_own",
  ],
  editor: [
    "forum:read_public",
    "forum:post",
    "forum:edit_own",
    "forum:delete_own",
    "forum:resolve_own",
    "content:edit_editorial",
  ],
  mod: [
    "forum:read_public",
    "forum:post",
    "forum:edit_own",
    "forum:delete_own",
    "forum:resolve_own",
    "forum:moderate",
  ],
  super_mod: [
    "forum:read_public",
    "forum:post",
    "forum:edit_own",
    "forum:delete_own",
    "forum:resolve_own",
    "forum:moderate",
    "forum:moderate_all",
    "forum:manage_cohorts",
    "content:edit_editorial",
    "admin:access",
    "admin:view_audit",
  ],
  admin: [
    "forum:read_public",
    "forum:post",
    "forum:edit_own",
    "forum:delete_own",
    "forum:resolve_own",
    "forum:moderate",
    "forum:moderate_all",
    "forum:manage_nodes",
    "forum:manage_cohorts",
    "content:edit_editorial",
    "admin:access",
    "admin:manage_roles",
    "admin:view_audit",
  ],
};

export type PermissionSubject = {
  id: string;
  role: UserRole;
  /** IDs de áreas fechadas (turmas) onde o utilizador é membro ativo. */
  cohortIds?: readonly string[];
  /** IDs de áreas atribuídas a um moderador local (`mod`). */
  moderatedNodeIds?: readonly string[];
};

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (USER_ROLES as readonly string[]).includes(value)
  );
}

export function hasPermission(
  subject: PermissionSubject | null | undefined,
  permission: Permission,
): boolean {
  const role: UserRole = subject?.role ?? "guest";
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canAccessNode(
  subject: PermissionSubject | null | undefined,
  node: { id: string; visibility: "public" | "members" | "cohort" | "admin" },
): boolean {
  const role: UserRole = subject?.role ?? "guest";
  if (role === "admin") return true;

  switch (node.visibility) {
    case "public":
      return true;
    case "members":
      return role !== "guest";
    case "cohort":
      return Boolean(subject?.cohortIds?.includes(node.id));
    case "admin":
      return false;
  }
}

export function canManageTargetRole(
  actorRole: UserRole,
  currentTargetRole: UserRole,
  nextTargetRole: UserRole,
): boolean {
  if (actorRole !== "admin") return false;
  if (USER_ROLE_RANK[nextTargetRole] > USER_ROLE_RANK[actorRole]) return false;
  if (USER_ROLE_RANK[currentTargetRole] > USER_ROLE_RANK[actorRole]) {
    return false;
  }
  return true;
}

export function resolveRankFromKarma(karma: number): string {
  if (karma >= 100) return "veterano";
  if (karma >= 50) return "contribuidor";
  if (karma >= 10) return "colaborador";
  return "membro";
}

export function resolveRoleFromEnv(
  loginOrId: string | undefined | null,
  fallback: UserRole = "member",
): UserRole {
  if (!loginOrId) return fallback;
  const admins = (process.env.ADMIN_GITHUB_LOGINS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (admins.includes(loginOrId.trim().toLowerCase())) {
    return "admin";
  }
  return fallback;
}
