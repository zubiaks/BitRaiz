/**
 * BitRaiz — Consulta da árvore hierárquica do fórum para a sessão atual.
 */

import { subjectFromAuthUser } from "./access";
import { buildForumTree, type ForumNodeBranch } from "./tree";
import { SEED_FORUM_NODES, type ForumNode } from "./types";
import type { SessionUserLike } from "@/lib/auth/session-subject";

export function getForumDirectoryTree(
  user: SessionUserLike | null | undefined,
  nodes: readonly ForumNode[] = SEED_FORUM_NODES,
): ForumNodeBranch[] {
  return buildForumTree(nodes, subjectFromAuthUser(user));
}
