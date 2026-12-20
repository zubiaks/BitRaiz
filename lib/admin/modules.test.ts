import { describe, expect, it } from "vitest";
import type { PermissionSubject } from "@/lib/auth/permissions";
import {
  ADMIN_MODULES,
  canAccessAdminModule,
  getAvailableAdminModules,
} from "./modules";

const GUEST: PermissionSubject = { id: "g1", role: "guest" };
const MEMBER: PermissionSubject = { id: "m1", role: "member" };
const MOD: PermissionSubject = { id: "mod1", role: "mod" };
const SUPER_MOD: PermissionSubject = { id: "sm1", role: "super_mod" };
const ADMIN: PermissionSubject = { id: "a1", role: "admin" };

describe("lib/admin/modules", () => {
  it("devolve lista vazia (fail-closed) para guest, member e mod", () => {
    expect(getAvailableAdminModules(undefined)).toEqual([]);
    expect(getAvailableAdminModules(GUEST)).toEqual([]);
    expect(getAvailableAdminModules(MEMBER)).toEqual([]);
    expect(getAvailableAdminModules(MOD)).toEqual([]);
  });

  it("limita super_mod a overview, cohorts, audit e moderacao por ordem", () => {
    const modules = getAvailableAdminModules(SUPER_MOD);
    expect(modules.map((m) => m.id)).toEqual([
      "overview",
      "cohorts",
      "audit",
      "moderacao",
    ]);

    expect(canAccessAdminModule(SUPER_MOD, "overview")).toBe(true);
    expect(canAccessAdminModule(SUPER_MOD, "cohorts")).toBe(true);
    expect(canAccessAdminModule(SUPER_MOD, "audit")).toBe(true);
    expect(canAccessAdminModule(SUPER_MOD, "moderacao")).toBe(true);
    expect(canAccessAdminModule(SUPER_MOD, "nodes")).toBe(false);
    expect(canAccessAdminModule(SUPER_MOD, "roles")).toBe(false);
  });

  it("expõe todos os módulos ordenados para admin", () => {
    const modules = getAvailableAdminModules(ADMIN);
    expect(modules.map((m) => m.id)).toEqual(ADMIN_MODULES.map((m) => m.id));
    expect(canAccessAdminModule(ADMIN, "roles")).toBe(true);
    expect(canAccessAdminModule(ADMIN, "nodes")).toBe(true);
  });
});
