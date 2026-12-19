/**
 * BitRaiz — Validação e regras de mutação de nós do fórum (Área / Pasta / Subpasta).
 */

import {
  FORUM_NODE_KINDS,
  FORUM_VISIBILITIES,
  slugifyForumTitle,
  type ForumCohortConfig,
  type ForumNode,
  type ForumNodeKind,
  type ForumVisibility,
} from "@/lib/forum/types";

export type CreateForumNodeInput = {
  name: unknown;
  slug?: unknown;
  description?: unknown;
  parentId?: unknown;
  kind: unknown;
  position?: unknown;
  visibility: unknown;
  isLocked?: unknown;
  cohort?: unknown;
};

export type NodeMutationResult =
  { ok: true; node: ForumNode } | { ok: false; error: string };

const ALLOWED_CHILD_KIND: Record<ForumNodeKind, readonly ForumNodeKind[]> = {
  area: ["folder"],
  folder: ["subfolder"],
  subfolder: [],
};

function parseCohortConfig(
  visibility: ForumVisibility,
  raw: unknown,
): { ok: true; value?: ForumCohortConfig } | { ok: false; error: string } {
  if (visibility !== "cohort") {
    return { ok: true, value: undefined };
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return {
      ok: false,
      error: "Nós com visibilidade 'cohort' exigem configuração de turma.",
    };
  }

  const obj = raw as Record<string, unknown>;
  const rulesSummary =
    typeof obj.rulesSummary === "string" ? obj.rulesSummary.trim() : "";
  if (rulesSummary.length < 5) {
    return {
      ok: false,
      error: "O resumo de regras da turma deve ter pelo menos 5 caracteres.",
    };
  }

  const status = obj.status;
  if (status !== "active" && status !== "archived" && status !== "hidden") {
    return { ok: false, error: "Estado de turma inválido." };
  }

  return {
    ok: true,
    value: {
      rulesSummary,
      requireRulesAck: Boolean(obj.requireRulesAck),
      status,
      inviteCodeEnabled: Boolean(obj.inviteCodeEnabled),
    },
  };
}

export function validateAndBuildForumNode(
  input: CreateForumNodeInput,
  existingNodes: readonly ForumNode[],
): NodeMutationResult {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    return {
      ok: false,
      error: "O nome do nó deve ter entre 2 e 80 caracteres.",
    };
  }

  if (
    typeof input.kind !== "string" ||
    !(FORUM_NODE_KINDS as readonly string[]).includes(input.kind)
  ) {
    return { ok: false, error: "Tipo de nó inválido." };
  }
  const kind = input.kind as ForumNodeKind;

  if (
    typeof input.visibility !== "string" ||
    !(FORUM_VISIBILITIES as readonly string[]).includes(input.visibility)
  ) {
    return { ok: false, error: "Visibilidade inválida." };
  }
  const visibility = input.visibility as ForumVisibility;

  const rawParentId =
    input.parentId === null ||
    input.parentId === "" ||
    input.parentId === undefined
      ? null
      : String(input.parentId);

  if (kind === "area") {
    if (rawParentId !== null) {
      return { ok: false, error: "Uma área de topo não pode ter parentId." };
    }
  } else {
    if (!rawParentId) {
      return {
        ok: false,
        error: "Pastas e subpastas exigem um nó pai (parentId).",
      };
    }

    const parent = existingNodes.find((n) => n.id === rawParentId);
    if (!parent) {
      return { ok: false, error: "Nó pai inexistente." };
    }

    if (!ALLOWED_CHILD_KIND[parent.kind].includes(kind)) {
      return {
        ok: false,
        error: `Hierarquia inválida: '${kind}' não pode ficar dentro de '${parent.kind}'.`,
      };
    }
  }

  const cohortResult = parseCohortConfig(visibility, input.cohort);
  if (!cohortResult.ok) {
    return cohortResult;
  }

  const position =
    typeof input.position === "number" && Number.isFinite(input.position)
      ? Math.max(0, Math.min(9999, Math.trunc(input.position)))
      : 100;

  const slugSource =
    typeof input.slug === "string" && input.slug.trim() ? input.slug : name;
  const slug = slugifyForumTitle(slugSource);

  if (existingNodes.some((n) => n.slug === slug)) {
    return { ok: false, error: "Já existe um nó com esse slug." };
  }

  const description =
    typeof input.description === "string"
      ? input.description.trim().slice(0, 240)
      : "";

  const node: ForumNode = {
    id: `node-${slug}-${Date.now().toString(36)}`,
    slug,
    name,
    description,
    parentId: rawParentId,
    kind,
    position,
    visibility,
    isLocked: Boolean(input.isLocked),
    ...(cohortResult.value ? { cohort: cohortResult.value } : {}),
  };

  return { ok: true, node };
}
