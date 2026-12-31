"use client";

import { USER_ROLE_COLORS, USER_ROLE_LABELS } from "@/lib/auth/permissions";
import { resolveRankFromKarma } from "@/lib/auth/permissions";

interface AuthorAvatarProps {
  displayName: string;
  role?: string;
  rank?: string | null;
  team?: string | null;
  size?: number;
  src?: string | null;
  karma?: number;
}

export function AuthorAvatar({
  displayName,
  role,
  rank,
  team,
  size = 64,
  src,
  karma,
}: AuthorAvatarProps) {
  const hexColor =
    role && USER_ROLE_COLORS[role as keyof typeof USER_ROLE_COLORS]
      ? USER_ROLE_COLORS[role as keyof typeof USER_ROLE_COLORS]
      : USER_ROLE_COLORS.member;

  const roleLabel =
    role && USER_ROLE_LABELS[role as keyof typeof USER_ROLE_LABELS]
      ? USER_ROLE_LABELS[role as keyof typeof USER_ROLE_LABELS]
      : "Membro";

  const resolvedRank =
    rank || (karma !== undefined ? resolveRankFromKarma(karma) : null);

  // Moldura por role/rank
  const frameStyle: React.CSSProperties = (() => {
    if (role === "admin") {
      return {
        border: "2px solid #dc2626",
        boxShadow: "0 0 8px 2px rgba(220, 38, 38, 0.4)",
        borderRadius: "0.7rem",
      };
    }
    if (role === "moderator" || role === "mod") {
      return {
        border: "2px solid #2563eb",
        boxShadow: "0 0 6px 1px rgba(37, 99, 235, 0.3)",
        borderRadius: "0.7rem",
      };
    }
    if (resolvedRank === "veterano") {
      return {
        border: "2px solid #7c3aed",
        boxShadow: "0 0 6px 1px rgba(124, 58, 237, 0.3)",
        borderRadius: "0.7rem",
      };
    }
    if (resolvedRank === "contribuidor") {
      return {
        border: "2px solid #10b981",
        boxShadow: "0 0 5px 1px rgba(16, 185, 129, 0.25)",
        borderRadius: "0.7rem",
      };
    }
    if (resolvedRank === "colaborador") {
      return {
        border: "2px solid #f59e0b",
        boxShadow: "0 0 5px 1px rgba(245, 158, 11, 0.25)",
        borderRadius: "0.7rem",
      };
    }
    return {
      border: "1px solid currentColor",
      borderRadius: "0.6rem",
    };
  })();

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
          overflow: "hidden",
          background: isMuted
            ? "color-mix(in srgb, currentColor 12%, transparent)"
            : "color-mix(in srgb, var(--muted) 70%, transparent)",
          color: isMuted ? "currentColor" : hexColor,
          fontSize: Math.round(size / 3.2) + "px",
          fontWeight: 700,
          lineHeight: 1,
          ...frameStyle,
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
        {resolvedRank ? (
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
            {resolvedRank}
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
        {karma !== undefined && karma !== null ? (
          <span
            style={{
              display: "inline-block",
              marginTop: "0.15rem",
              fontSize: "0.62rem",
              color: "var(--muted-foreground)",
              fontWeight: 600,
            }}
          >
            Karma {karma}
          </span>
        ) : null}
      </div>
    </span>
  );
}
