"use client";

import { useState } from "react";

interface SignatureProps {
  src: string | null;
  alt?: string;
  maxWidth?: number;
}

export function Signature({
  src,
  alt = "Assinatura",
  maxWidth = 320,
}: SignatureProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        style={{
          display: "inline-block",
          width: maxWidth,
          height: 48,
          background: "color-mix(in srgb, var(--muted) 40%, transparent)",
          borderRadius: "0.375rem",
        }}
        aria-label="Sem assinatura"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- [Signature.tsx] motivo: assinatura de utilizador com URL R2 e fallback para placeholder | rever quando: migrar assinaturas para next/image com domínio R2 configurado
    <img
      src={src}
      alt={alt}
      style={{ maxWidth, height: "auto", display: "block" }}
      onError={() => setFailed(true)}
      onLoad={(e) => {
        if (e.currentTarget.naturalWidth === 0) setFailed(true);
      }}
    />
  );
}
