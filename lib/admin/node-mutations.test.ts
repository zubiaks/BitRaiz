import { describe, expect, it } from "vitest";
import { SEED_FORUM_NODES } from "@/lib/forum/types";
import { validateAndBuildForumNode } from "./node-mutations";

describe("lib/admin/node-mutations", () => {
  it("cria uma área válida sem parentId", () => {
    const result = validateAndBuildForumNode(
      {
        name: "NOC Avançado",
        description: "Laboratórios de encaminhamento e BGP.",
        kind: "area",
        position: 45,
        visibility: "public",
      },
      SEED_FORUM_NODES,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.node.kind).toBe("area");
      expect(result.node.parentId).toBeNull();
      expect(result.node.slug).toBe("noc-avancado");
      expect(result.node.position).toBe(45);
    }
  });

  it("rejeita hierarquias inválidas entre tipos de nó", () => {
    const areaWithParent = validateAndBuildForumNode(
      {
        name: "Área Inválida",
        kind: "area",
        parentId: "area-noc",
        visibility: "public",
      },
      SEED_FORUM_NODES,
    );
    expect(areaWithParent.ok).toBe(false);

    const subfolderUnderArea = validateAndBuildForumNode(
      {
        name: "Subpasta Direta",
        kind: "subfolder",
        parentId: "area-noc",
        visibility: "public",
      },
      SEED_FORUM_NODES,
    );
    expect(subfolderUnderArea.ok).toBe(false);
  });

  it("exige configuração de turma válida para nós cohort", () => {
    const missingConfig = validateAndBuildForumNode(
      {
        name: "Turma Sem Regras",
        kind: "area",
        visibility: "cohort",
      },
      SEED_FORUM_NODES,
    );
    expect(missingConfig.ok).toBe(false);

    const validCohort = validateAndBuildForumNode(
      {
        name: "Turma Redes 2026",
        kind: "area",
        visibility: "cohort",
        cohort: {
          rulesSummary: "Material restrito à turma.",
          requireRulesAck: true,
          status: "active",
        },
      },
      SEED_FORUM_NODES,
    );
    expect(validCohort.ok).toBe(true);
  });

  it("impede slugs duplicados", () => {
    const duplicate = validateAndBuildForumNode(
      {
        name: "NOC Broadcast",
        kind: "area",
        visibility: "public",
      },
      SEED_FORUM_NODES,
    );
    expect(duplicate.ok).toBe(false);
  });
});
