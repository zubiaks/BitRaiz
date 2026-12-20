/**
 * BitRaiz — Registo modular do painel /admin.
 *
 * Cada módulo declara a permissão mínima necessária para aparecer na UI
 * e para ser consultado/executado nas rotas administrativas.
 */

import {
  hasPermission,
  type Permission,
  type PermissionSubject,
} from "@/lib/auth/permissions";

export type AdminModuleId =
  "overview" | "nodes" | "cohorts" | "roles" | "audit" | "moderacao";

export type AdminModuleDefinition = {
  id: AdminModuleId;
  slug: string;
  label: string;
  description: string;
  requiredPermission: Permission;
  order: number;
};

export const ADMIN_MODULES: readonly AdminModuleDefinition[] = [
  {
    id: "overview",
    slug: "overview",
    label: "NOC Overview",
    description: "Estado geral da comunidade, atalhos e resumo de staff.",
    requiredPermission: "admin:access",
    order: 10,
  },
  {
    id: "nodes",
    slug: "nodes",
    label: "Áreas & Árvore",
    description:
      "Hierarquia Área → Pasta → Subpasta, bloqueios e visibilidade.",
    requiredPermission: "forum:manage_nodes",
    order: 20,
  },
  {
    id: "cohorts",
    slug: "cohorts",
    label: "Turmas (Cohorts)",
    description: "Áreas fechadas, regras próprias e adesão de alunos.",
    requiredPermission: "forum:manage_cohorts",
    order: 30,
  },
  {
    id: "roles",
    slug: "roles",
    label: "Cargos & Staff",
    description: "Gestão de papéis RBAC com proteção contra escalada.",
    requiredPermission: "admin:manage_roles",
    order: 40,
  },
  {
    id: "audit",
    slug: "audit",
    label: "Auditoria",
    description:
      "Histórico cronológico de alterações administrativas e moderação.",
    requiredPermission: "admin:view_audit",
    order: 50,
  },
  {
    id: "moderacao",
    slug: "moderacao",
    label: "Moderação",
    description:
      "Denúncias de tópicos e respostas, bloqueio e ocultação de conteúdos.",
    requiredPermission: "forum:moderate",
    order: 60,
  },
];

export function getAvailableAdminModules(
  subject: PermissionSubject | null | undefined,
): AdminModuleDefinition[] {
  if (!hasPermission(subject, "admin:access")) {
    return [];
  }

  return ADMIN_MODULES.filter((mod) =>
    hasPermission(subject, mod.requiredPermission),
  ).sort((a, b) => a.order - b.order);
}

export function canAccessAdminModule(
  subject: PermissionSubject | null | undefined,
  moduleId: AdminModuleId,
): boolean {
  const mod = ADMIN_MODULES.find((item) => item.id === moduleId);
  if (!mod) return false;
  if (!hasPermission(subject, "admin:access")) return false;
  return hasPermission(subject, mod.requiredPermission);
}
