"use client";

import { USER_ROLE_COLORS, USER_ROLE_LABELS } from "@/lib/auth/permissions";

interface AuthorAvatarProps {
  displayName: string;
  role?: string;
  rank?: string | null;
  team?: string | null;
  size?: number;
  src?: string | null;
}

export function AuthorAvatar({
  displayName,
  role,
  rank,
  team,
  size = 64,
  src,
}: AuthorAvatarProps) {
  const hexColor =
    role && USER_ROLE_COLORS[role as keyof typeof USER_ROLE_COLORS]
      ? USER_ROLE_COLORS[role as keyof typeof USER_ROLE_COLORS]
      : USER_ROLE_COLORS.member;

  const roleLabel =
    role && USER_ROLE_LABELS[role as keyof typeof USER_ROLE_LABELS]
      ? USER_ROLE_LABELS[role as keyof typeof USER_ROLE_LABELS]
      : "Membro";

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
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.25rem",
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: Math.round(size * 0.75),
          minWidth: size,
          minHeight: Math.round(size * 0.75),
          borderRadius: "0.6rem",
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
        title={team ? `${displayName} · ${team}` : displayName}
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
      <div style={{ textAlign: "center" }}>
        {rank ? (
          <span
            style={{
              display: "inline-block",
              fontSize: "0.72rem",
              fontWeight: 700,
              color: hexColor,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            {rank}
          </span>
        ) : (
          <span
            style={{
              display: "inline-block",
              fontSize: "0.72rem",
              fontWeight: 600,
              color: hexColor,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            {roleLabel}
          </span>
        )}
        {team ? (
          <span
            style={{
              display: "inline-block",
              marginTop: "0.15rem",
              fontSize: "0.62rem",
              color: "var(--muted)",
            }}
          >
            {team}
          </span>
        ) : null}
      </div>
    </span>
  );
}
