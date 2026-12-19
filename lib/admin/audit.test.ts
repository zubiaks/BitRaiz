import { beforeEach, describe, expect, it } from "vitest";
import {
  appendAuditEntry,
  clearAuditEntriesForTests,
  listAuditEntries,
} from "./audit";

describe("lib/admin/audit", () => {
  beforeEach(() => {
    clearAuditEntriesForTests();
  });

  it("regista entradas por ordem mais recente primeiro e respeita o limite", () => {
    appendAuditEntry({
      action: "node.created",
      actorId: "u-admin",
      actorRole: "admin",
      targetType: "node",
      targetId: "node-1",
      summary: "Criou área NOC.",
    });

    appendAuditEntry({
      action: "role.updated",
      actorId: "u-admin",
      actorRole: "admin",
      targetType: "user",
      targetId: "u-42",
      summary: "Promoveu u-42 a mod.",
    });

    const all = listAuditEntries();
    expect(all).toHaveLength(2);
    expect(all[0].action).toBe("role.updated");
    expect(all[1].action).toBe("node.created");

    const topOne = listAuditEntries(1);
    expect(topOne).toHaveLength(1);
    expect(topOne[0].id).toBe(all[0].id);
  });

  it("corta o buffer em memória ao atingir o limite de 200 registos", () => {
    for (let i = 0; i < 215; i += 1) {
      appendAuditEntry({
        action: "thread.locked",
        actorId: "u-mod",
        actorRole: "mod",
        targetType: "thread",
        targetId: `t-${i}`,
        summary: `Bloqueou tópico ${i}.`,
      });
    }

    const entries = listAuditEntries(500);
    expect(entries).toHaveLength(200);
    expect(entries[0].targetId).toBe("t-214");
    expect(entries[199].targetId).toBe("t-15");
  });
});
