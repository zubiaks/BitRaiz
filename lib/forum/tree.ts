/**
 * BitRaiz — Construção e filtragem da árvore dinâmica do fórum.
 *
 * Mantém a regra fail-closed: nós privados (cohort/admin) nunca aparecem
 * na árvore, em breadcrumbs nem em contagens para quem não tem acesso.
 */

import {
  canAccessNode,
  hasPermission,
  type PermissionSubject,
} from "@/lib/auth/permissions";
import type { ForumNode } from "./types";

export type ForumNodeBranch = ForumNode & {
  children: ForumNodeBranch[];
};

function compareNodes(a: ForumNode, b: ForumNode): number {
  if (a.position !== b.position) {
    return a.position - b.position;
  }
  return a.name.localeCompare(b.name, "pt-PT");
}

export function filterVisibleNodes(
  nodes: readonly ForumNode[],
  subject: PermissionSubject | null | undefined,
): ForumNode[] {
  const byId = new Map<string, ForumNode>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }

  return nodes.filter((node) => {
    if (!canAccessNode(subject, node)) return false;

    // Garante que uma pasta/subpasta filha nunca vaza se um ancestral for privado.
    let currentParentId = node.parentId;
    const visited = new Set<string>([node.id]);

    while (currentParentId) {
      if (visited.has(currentParentId)) return false;
      visited.add(currentParentId);

      const parent = byId.get(currentParentId);
      if (!parent) return false;
      if (!canAccessNode(subject, parent)) return false;

      currentParentId = parent.parentId;
    }

    return true;
  });
}

export function buildForumTree(
  nodes: readonly ForumNode[],
  subject: PermissionSubject | null | undefined,
): ForumNodeBranch[] {
  const visible = filterVisibleNodes(nodes, subject).sort(compareNodes);
  const branches = new Map<string, ForumNodeBranch>();

  for (const node of visible) {
    branches.set(node.id, { ...node, children: [] });
  }

  const roots: ForumNodeBranch[] = [];

  for (const node of visible) {
    const branch = branches.get(node.id);
    if (!branch) continue;

    if (node.parentId && branches.has(node.parentId)) {
      branches.get(node.parentId)!.children.push(branch);
    } else {
      roots.push(branch);
    }
  }

  return roots;
}

export function getNodeBreadcrumbs(
  nodes: readonly ForumNode[],
  nodeId: string,
  subject: PermissionSubject | null | undefined,
): ForumNode[] {
  const visible = filterVisibleNodes(nodes, subject);
  const byId = new Map<string, ForumNode>();
  for (const node of visible) {
    byId.set(node.id, node);
  }

  const trail: ForumNode[] = [];
  let current = byId.get(nodeId);
  const visited = new Set<string>();

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    trail.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }

  return trail;
}

export function canPostInNode(
  subject: PermissionSubject | null | undefined,
  node: ForumNode,
): boolean {
  if (!canAccessNode(subject, node)) return false;
  if (!hasPermission(subject, "forum:post")) return false;

  if (node.visibility === "cohort" && node.cohort?.status === "archived") {
    return (
      hasPermission(subject, "forum:manage_cohorts") ||
      hasPermission(subject, "forum:moderate_all")
    );
  }

  if (node.isLocked) {
    return (
      hasPermission(subject, "forum:moderate") ||
      hasPermission(subject, "forum:manage_nodes")
    );
  }

  return true;
}
