import type { UserRole } from "@/lib/auth/permissions";

export type ComposerTier = "user" | "mod" | "admin";

export type ComposerCapabilities = {
  tier: ComposerTier;
  canCodeBlocks: boolean;
  canPinOrLock: boolean;
  canStaffAnnounce: boolean;
};

export function resolveComposerTier(
  role: UserRole | null | undefined,
): ComposerTier {
  if (role === "admin") return "admin";
  if (role === "mod" || role === "super_mod") return "mod";
  return "user";
}

export function getComposerCapabilities(
  role: UserRole | null | undefined,
): ComposerCapabilities {
  const tier = resolveComposerTier(role);
  return {
    tier,
    canCodeBlocks: tier !== "user",
    canPinOrLock: tier !== "user",
    canStaffAnnounce: tier === "admin",
  };
}
