import type { UserRole } from "@/lib/auth/permissions";
import {
  resolveComposerTier,
  type ComposerTier,
} from "@/lib/forum/composer-profile";

export type ForumUiCapabilities = {
  tier: ComposerTier;
  createLabel: string;
  showModControls: boolean;
  showAdminLink: boolean;
  canBypassLockedNode: boolean;
};

export function getForumUiCapabilities(
  role: UserRole | null | undefined,
): ForumUiCapabilities {
  const tier = resolveComposerTier(role);

  if (tier === "admin") {
    return {
      tier,
      createLabel: "Criar post",
      showModControls: true,
      showAdminLink: true,
      canBypassLockedNode: true,
    };
  }

  if (tier === "mod") {
    return {
      tier,
      createLabel: "Criar post",
      showModControls: true,
      showAdminLink: false,
      canBypassLockedNode: true,
    };
  }

  return {
    tier,
    createLabel: "Criar post",
    showModControls: false,
    showAdminLink: false,
    canBypassLockedNode: false,
  };
}
