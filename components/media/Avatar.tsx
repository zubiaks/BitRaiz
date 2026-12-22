"use client";

import { useState } from "react";

interface AvatarProps {
  src: string | null;
  displayName: string;
  size?: number;
}

export function Avatar({ src, displayName, size = 40 }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials =
    displayName
      .split(/\s+/)
      .map((p) => p.charAt(0).toUpperCase())
      .slice(0, 2)
      .join("") || "?";

  const showImage = src && !failed;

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
        background: "color-mix(in srgb, var(--muted) 70%, transparent)",
        fontSize: Math.round(size / 3.2) + "px",
        fontWeight: 700,
        lineHeight: 1,
      }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- [Avatar.tsx] motivo: avatar de utilizador com URL R2 de dimensão variável e fallback para iniciais | rever quando: migrar avatares para next/image com domínio R2 configurado
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
          onError={() => setFailed(true)}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth === 0) setFailed(true);
          }}
        />
      ) : (
        initials
      )}
    </span>
  );
}
