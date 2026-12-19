/**
 * BitRaiz — Rota protegida para listar e validar/registar nós do fórum.
 */

import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { appendAuditEntry } from "@/lib/admin/audit";
import { validateAndBuildForumNode } from "@/lib/admin/node-mutations";
import { subjectFromAuthUser, userCan } from "@/lib/forum/access";
import { buildForumTree } from "@/lib/forum/tree";
import { SEED_FORUM_NODES } from "@/lib/forum/types";

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401 },
    );
  }

  if (!userCan(user, "forum:manage_nodes")) {
    return NextResponse.json(
      { error: "Sem permissão para gerir nós do fórum." },
      { status: 403 },
    );
  }

  const subject = subjectFromAuthUser(user);
  const tree = buildForumTree(SEED_FORUM_NODES, subject);

  return NextResponse.json({
    nodes: SEED_FORUM_NODES,
    tree,
  });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401 },
    );
  }

  if (!userCan(user, "forum:manage_nodes")) {
    return NextResponse.json(
      { error: "Sem permissão para criar nós do fórum." },
      { status: 403 },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const payload = raw as Record<string, unknown>;
  const result = validateAndBuildForumNode(
    {
      name: payload.name,
      slug: payload.slug,
      description: payload.description,
      parentId: payload.parentId,
      kind: payload.kind,
      position: payload.position,
      visibility: payload.visibility,
      isLocked: payload.isLocked,
      cohort: payload.cohort,
    },
    SEED_FORUM_NODES,
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const subject = subjectFromAuthUser(user);
  const audit = appendAuditEntry({
    action: "node.created",
    actorId: subject.id,
    actorRole: subject.role,
    targetType: "node",
    targetId: result.node.id,
    summary: `Criou nó '${result.node.name}' (${result.node.kind}, ${result.node.visibility}).`,
  });

  return NextResponse.json(
    {
      node: result.node,
      audit,
      persisted: false,
    },
    { status: 201 },
  );
}
