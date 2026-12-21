"use client";

import { USER_ROLE_COLORS } from "@/lib/auth/permissions";

interface AuthorAvatarProps {
  displayName: string;
  role?: string;
  size?: number;
  src?: string | null;
}

export function AuthorAvatar({
  displayName,
  role,
  size = 64,
  src,
}: AuthorAvatarProps) {
  const hexColor =
    role && USER_ROLE_COLORS[role as keyof typeof USER_ROLE_COLORS]
      ? USER_ROLE_COLORS[role as keyof typeof USER_ROLE_COLORS]
      : USER_ROLE_COLORS.member;

  const initials =
    displayName
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join("") || "?";

  const isMuted = hexColor === USER_ROLE_COLORS.guest;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        borderRadius: "9999px",
        overflow: "hidden",
        border: "1px solid currentColor",
        background: isMuted
          ? "color-mix(in srgb, currentColor 12%, transparent)"
          : "color-mix(in srgb, var(--muted) 70%, transparent)",
        color: isMuted ? "currentColor" : hexColor,
        fontSize: Math.round(size / 3.2) + "px",
        fontWeight: 700,
        lineHeight: 1,
      }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      ) : (
        initials
      )}
    </span>
  );
}
