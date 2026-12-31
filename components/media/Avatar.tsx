"use client";

import { useState } from "react";

interface AvatarProps {
  src: string | null;
  displayName: string;
  size?: number;
  width?: number;
  height?: number;
  circle?: boolean;
}

export function Avatar({
  src,
  displayName,
  size = 40,
  width,
  height,
  circle = false,
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials =
    displayName
      .split(/\s+/)
      .map((p) => p.charAt(0).toUpperCase())
      .slice(0, 2)
      .join("") || "?";

  const boxWidth = width ?? size;
  const boxHeight = height ?? size;
  const showImage = src && !failed;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: boxWidth,
        height: boxHeight,
        minWidth: boxWidth,
        minHeight: boxHeight,
        borderRadius: circle ? "50%" : "0.5rem",
        overflow: "hidden",
        background: "color-mix(in srgb, var(--muted) 70%, transparent)",
        fontSize: Math.round(Math.min(boxWidth, boxHeight) / 3.2) + "px",
        fontWeight: 700,
        lineHeight: 1,
      }}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- [Avatar.tsx] motivo: avatar de utilizador com URL de storage de dimensão variável e fallback para iniciais | rever quando: migrar avatares para next/image com domínio de storage configurado
        <img
          src={src}
          alt=""
          width={boxWidth}
          height={boxHeight}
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
