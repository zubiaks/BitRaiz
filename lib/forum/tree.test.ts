import { describe, expect, it } from "vitest";
import type { PermissionSubject } from "@/lib/auth/permissions";
import {
  buildForumTree,
  canPostInNode,
  filterVisibleNodes,
  getNodeBreadcrumbs,
} from "./tree";
import { SEED_FORUM_NODES, type ForumNode } from "./types";

const GUEST: PermissionSubject = { id: "g1", role: "guest" };
const MEMBER: PermissionSubject = { id: "m1", role: "member", cohortIds: [] };
const MOD: PermissionSubject = { id: "mod1", role: "mod", cohortIds: [] };
const ADMIN: PermissionSubject = { id: "a1", role: "admin" };

const CUSTOM_NODES: readonly ForumNode[] = [
  ...SEED_FORUM_NODES,
  {
    id: "area-turma-cet",
    slug: "turma-cet-2026",
    name: "Turma CET 2026",
    description: "Área privada da turma.",
    parentId: null,
    kind: "area",
    position: 70,
    visibility: "cohort",
    isLocked: false,
    cohort: {
      rulesSummary: "Sem partilha externa de enunciados.",
      requireRulesAck: true,
      status: "active",
    },
  },
  {
    id: "folder-turma-labs",
    slug: "labs-da-turma",
    name: "Labs da Turma",
    description: "Pasta dentro da turma privada.",
    parentId: "area-turma-cet",
    kind: "folder",
    position: 10,
    visibility: "public",
    isLocked: false,
  },
  {
    id: "folder-turma-arquivo",
    slug: "arquivo-modulo-1",
    name: "Arquivo Módulo 1",
    description: "Turma arquivada.",
    parentId: null,
    kind: "area",
    position: 80,
    visibility: "cohort",
    isLocked: false,
    cohort: {
      rulesSummary: "Somente leitura.",
      requireRulesAck: false,
      status: "archived",
    },
  },
];

describe("lib/forum/tree", () => {
  it("constrói a árvore ordenada e coloca Fora da Terminal no fim", () => {
    const tree = buildForumTree(SEED_FORUM_NODES, GUEST);
    const rootSlugs = tree.map((node) => node.slug);

    expect(rootSlugs[0]).toBe("noc-broadcast");
    expect(rootSlugs.at(-1)).toBe("fora-da-terminal");

    const noc = tree.find((node) => node.slug === "noc-broadcast");
    expect(noc?.children.map((child) => child.slug)).toEqual([
      "avisos-do-kernel",
      "handshake-inicial",
    ]);
  });

  it("oculta áreas cohort e pastas filhas a quem não pertence à turma", () => {
    const outsideIds = filterVisibleNodes(CUSTOM_NODES, MEMBER).map(
      (n) => n.id,
    );
    expect(outsideIds).not.toContain("area-turma-cet");
    expect(outsideIds).not.toContain("folder-turma-labs");

    const memberInCohort: PermissionSubject = {
      id: "m2",
      role: "member",
      cohortIds: ["area-turma-cet"],
    };
    const insideIds = filterVisibleNodes(CUSTOM_NODES, memberInCohort).map(
      (n) => n.id,
    );
    expect(insideIds).toContain("area-turma-cet");
    expect(insideIds).toContain("folder-turma-labs");
  });

  it("devolve breadcrumbs apenas até ao último nó visível", () => {
    const trailGuest = getNodeBreadcrumbs(
      CUSTOM_NODES,
      "folder-turma-labs",
      MEMBER,
    );
    expect(trailGuest).toEqual([]);

    const trailAdmin = getNodeBreadcrumbs(
      CUSTOM_NODES,
      "folder-turma-labs",
      ADMIN,
    );
    expect(trailAdmin.map((n) => n.id)).toEqual([
      "area-turma-cet",
      "folder-turma-labs",
    ]);
  });

  it("respeita pastas bloqueadas (isLocked) e turmas arquivadas", () => {
    const avisos = SEED_FORUM_NODES.find((n) => n.id === "folder-avisos")!;
    const handshake = SEED_FORUM_NODES.find(
      (n) => n.id === "folder-handshake",
    )!;
    const archivedCohort = CUSTOM_NODES.find(
      (n) => n.id === "folder-turma-arquivo",
    )!;

    expect(canPostInNode(GUEST, handshake)).toBe(false);
    expect(canPostInNode(MEMBER, handshake)).toBe(true);
    expect(canPostInNode(MEMBER, avisos)).toBe(false);
    expect(canPostInNode(MOD, avisos)).toBe(true);

    const archivedMember: PermissionSubject = {
      id: "m3",
      role: "member",
      cohortIds: ["folder-turma-arquivo"],
    };
    expect(canPostInNode(archivedMember, archivedCohort)).toBe(false);
    expect(canPostInNode(ADMIN, archivedCohort)).toBe(true);
  });
});
