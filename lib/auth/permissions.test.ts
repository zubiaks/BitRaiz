import { afterEach, describe, expect, it } from "vitest";
import {
  canAccessNode,
  canManageTargetRole,
  hasPermission,
  isUserRole,
  resolveDisplayRank,
  resolveDisplayRankLabel,
  resolveRoleFromEnv,
  type PermissionSubject,
} from "./permissions";

const ORIGINAL_ADMINS = process.env.ADMIN_GITHUB_LOGINS;

afterEach(() => {
  if (ORIGINAL_ADMINS === undefined) {
    delete process.env.ADMIN_GITHUB_LOGINS;
  } else {
    process.env.ADMIN_GITHUB_LOGINS = ORIGINAL_ADMINS;
  }
});

describe("lib/auth/permissions", () => {
  it("valida papéis conhecidos com isUserRole", () => {
    expect(isUserRole("admin")).toBe(true);
    expect(isUserRole("super_mod")).toBe(true);
    expect(isUserRole("mod")).toBe(true);
    expect(isUserRole("editor")).toBe(true);
    expect(isUserRole("member")).toBe(true);
    expect(isUserRole("guest")).toBe(true);
    expect(isUserRole("owner")).toBe(false);
    expect(isUserRole(null)).toBe(false);
  });

  it("aplica matriz de permissões por papel e falhar-fechado para guest", () => {
    const guest: PermissionSubject = { id: "g1", role: "guest" };
    const member: PermissionSubject = { id: "m1", role: "member" };
    const editor: PermissionSubject = { id: "e1", role: "editor" };
    const mod: PermissionSubject = { id: "mod1", role: "mod" };
    const superMod: PermissionSubject = { id: "sm1", role: "super_mod" };
    const admin: PermissionSubject = { id: "a1", role: "admin" };

    expect(hasPermission(undefined, "forum:read_public")).toBe(true);
    expect(hasPermission(guest, "forum:post")).toBe(false);
    expect(hasPermission(guest, "admin:access")).toBe(false);

    expect(hasPermission(member, "forum:post")).toBe(true);
    expect(hasPermission(member, "forum:moderate")).toBe(false);
    expect(hasPermission(member, "admin:access")).toBe(false);

    expect(hasPermission(editor, "content:edit_editorial")).toBe(true);
    expect(hasPermission(editor, "forum:moderate")).toBe(false);
    expect(hasPermission(editor, "forum:manage_nodes")).toBe(false);

    expect(hasPermission(mod, "forum:moderate")).toBe(true);
    expect(hasPermission(mod, "forum:moderate_all")).toBe(false);
    expect(hasPermission(mod, "forum:manage_nodes")).toBe(false);

    expect(hasPermission(superMod, "forum:moderate_all")).toBe(true);
    expect(hasPermission(superMod, "forum:manage_cohorts")).toBe(true);
    expect(hasPermission(superMod, "admin:view_audit")).toBe(true);
    expect(hasPermission(superMod, "forum:manage_nodes")).toBe(false);
    expect(hasPermission(superMod, "admin:manage_roles")).toBe(false);

    expect(hasPermission(admin, "forum:manage_nodes")).toBe(true);
    expect(hasPermission(admin, "admin:manage_roles")).toBe(true);
  });

  it("valida acesso a nós públicos, de membros, de turma (cohort) e admin", () => {
    const memberInCohort: PermissionSubject = {
      id: "u1",
      role: "member",
      cohortIds: ["cohort-cet-2026"],
    };
    const memberOutside: PermissionSubject = {
      id: "u2",
      role: "member",
      cohortIds: [],
    };
    const admin: PermissionSubject = { id: "a1", role: "admin" };

    expect(canAccessNode(undefined, { id: "n1", visibility: "public" })).toBe(
      true,
    );
    expect(canAccessNode(undefined, { id: "n2", visibility: "members" })).toBe(
      false,
    );
    expect(
      canAccessNode(memberOutside, { id: "n2", visibility: "members" }),
    ).toBe(true);

    expect(
      canAccessNode(memberInCohort, {
        id: "cohort-cet-2026",
        visibility: "cohort",
      }),
    ).toBe(true);
    expect(
      canAccessNode(memberOutside, {
        id: "cohort-cet-2026",
        visibility: "cohort",
      }),
    ).toBe(false);

    expect(
      canAccessNode(memberInCohort, { id: "n-admin", visibility: "admin" }),
    ).toBe(false);
    expect(
      canAccessNode(admin, { id: "cohort-cet-2026", visibility: "cohort" }),
    ).toBe(true);
    expect(canAccessNode(admin, { id: "n-admin", visibility: "admin" })).toBe(
      true,
    );
  });

  it("impede gestão de cargos por não-admins", () => {
    expect(canManageTargetRole("member", "member", "mod")).toBe(false);
    expect(canManageTargetRole("super_mod", "member", "mod")).toBe(false);
    expect(canManageTargetRole("admin", "member", "mod")).toBe(true);
    expect(canManageTargetRole("admin", "mod", "super_mod")).toBe(true);
  });

  it("resolveDisplayRank mostra o papel dos staff mesmo com karma baixo", () => {
    expect(resolveDisplayRank("admin", null, 0)).toBe("Admin");
    expect(resolveDisplayRank("super_mod", null, 3)).toBe("Super Mod");
    expect(resolveDisplayRank("mod", "membro", 0)).toBe("Moderação");
    expect(resolveDisplayRank("editor", null, 0)).toBe("Editor");
  });

  it("resolveDisplayRank mantém cargos guardados não genéricos", () => {
    expect(resolveDisplayRank("member", "Colaborador", 2)).toBe("Colaborador");
    expect(resolveDisplayRank("member", "membro", 2)).toBe("membro");
    expect(resolveDisplayRank("member", "member", 2)).toBe("membro");
  });

  it("resolveDisplayRank usa o rank de karma para membros comuns", () => {
    expect(resolveDisplayRank("member", null, 0)).toBe("membro");
    expect(resolveDisplayRank("member", null, 25)).toBe("colaborador");
    expect(resolveDisplayRank("member", null, 100)).toBe("veterano");
    expect(resolveDisplayRank("member", undefined, undefined)).toBe("Membro");
    expect(resolveDisplayRank(null, null, undefined)).toBeNull();
  });

  it("resolveDisplayRankLabel usa os rótulos legíveis do rank de karma", () => {
    expect(resolveDisplayRankLabel("member", null, 0)).toBe("Membro");
    expect(resolveDisplayRankLabel("member", null, 25)).toBe("Colaborador");
    expect(resolveDisplayRankLabel("member", null, 100)).toBe("Veterano");
    expect(resolveDisplayRankLabel("member", "Colaborador", 2)).toBe(
      "Colaborador",
    );
    expect(resolveDisplayRankLabel("admin", null, 0)).toBe("Admin");
    expect(resolveDisplayRankLabel(null, null, undefined)).toBeNull();
  });

  it("resolve admin a partir de ADMIN_GITHUB_LOGINS sem sensibilidade a maiúsculas", () => {
    process.env.ADMIN_GITHUB_LOGINS = " Zubiaks , outro-admin ";

    expect(resolveRoleFromEnv("zubiaks")).toBe("admin");
    expect(resolveRoleFromEnv("OUTRO-ADMIN")).toBe("admin");
    expect(resolveRoleFromEnv("aluno-qualquer")).toBe("member");
    expect(resolveRoleFromEnv(undefined, "guest")).toBe("guest");
  });
});
